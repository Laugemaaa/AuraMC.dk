import { createHash } from 'node:crypto';
import { FORM_ROLES, GUARD_TERMS, validateApplication } from '../application-forms.js';

const snowflake = value => typeof value === 'string' && /^\d{16,22}$/.test(value);
const failure = (status, message) => Object.assign(new Error(message), { status });
const permissions = '117760'; // View Channel, Send Messages, Read History, Attach Files, Embed Links.
const plain = value => String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

export function ticketService({ store, botToken = '', guildId = '', categoryId = '', staffRoleIds = [], fetchDiscord = fetch } = {}) {
  const enabled = Boolean(botToken && snowflake(guildId) && snowflake(categoryId) && staffRoleIds.length && staffRoleIds.every(id => snowflake(id) && id !== guildId));
  const inflight = new Set();
  let botId;
  async function discord(path, options = {}) {
    let response;
    try { response = await fetchDiscord(`https://discord.com/api/v10${path}`, { ...options, headers: { Authorization: `Bot ${botToken}`, ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }, signal: AbortSignal.timeout(10000) }); }
    catch { throw failure(502, 'Discord svarer ikke lige nu. Vent lidt, og prøv igen med samme ansøgning.'); }
    if (response.status === 404 && path.includes('/members/')) throw failure(403, 'Du skal være medlem af AuraMCs Discord for at sende en ansøgning.');
    if (response.status === 429) throw failure(503, 'Discord har travlt. Vent et øjeblik, og prøv igen.');
    if (!response.ok) throw failure(502, 'Ticketen kunne ikke færdiggøres på Discord. Kontakt staff, eller prøv igen om lidt.');
    try { return await response.json(); } catch { throw failure(502, 'Discord returnerede et uventet svar.'); }
  }
  async function submit(me, raw) {
    if (!enabled) throw failure(503, 'Ansøgninger er ikke åbnet endnu.');
    if (!snowflake(me.id)) throw failure(401, 'Log ind med Discord igen.');
    if (!raw || typeof raw.requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw.requestId)) throw failure(400, 'Genindlæs siden, og prøv igen.');
    const data = validateApplication(raw), reference = `${me.id}:${raw.requestId}`;
    const fingerprint = createHash('sha256').update(JSON.stringify(data)).digest('hex');
    let record = store.db.prepare('SELECT * FROM application_tickets WHERE user_id=? AND request_id=?').get(me.id, raw.requestId);
    if (record && record.fingerprint !== fingerprint) throw failure(409, 'Denne ansøgning er allerede under behandling. Send det oprindelige indhold igen, eller genindlæs siden for at starte en ny.');
    const result = () => ({ ticketUrl: `https://discord.com/channels/${guildId}/${record.channel_id}` });
    if (record?.message_id) return result();
    if (inflight.has(reference)) throw failure(409, 'Din ansøgning er allerede ved at blive sendt. Vent lidt, og prøv igen.');
    inflight.add(reference);
    try {
      if (!record) {
        const recent = store.db.prepare('SELECT created_at FROM application_tickets WHERE user_id=? ORDER BY created_at DESC LIMIT 1').get(me.id);
        if (recent && Date.now() - recent.created_at < 300000) throw failure(429, 'Vent fem minutter, før du sender en ny ansøgning.');
        const daily = store.db.prepare('SELECT COUNT(*) AS n FROM application_tickets WHERE user_id=? AND created_at>?').get(me.id, Date.now() - 86400000);
        if (daily.n >= 5) throw failure(429, 'Du kan sende højst fem ansøgninger om dagen.');
        await discord(`/guilds/${guildId}/members/${me.id}`);
        const category = await discord(`/channels/${categoryId}`);
        if (category.type !== 4 || category.guild_id !== guildId) throw failure(503, 'Ticketkategorien er ikke konfigureret korrekt. Kontakt staff.');
        if (!botId) { const profile = await discord('/users/@me'); if (!snowflake(profile.id) || !profile.bot) throw failure(503, 'Discord-botten er ikke konfigureret korrekt.'); botId = profile.id; }
        store.db.prepare('INSERT INTO application_tickets(user_id,request_id,fingerprint,created_at) VALUES(?,?,?,?)').run(me.id, raw.requestId, fingerprint, Date.now());
        record = store.db.prepare('SELECT * FROM application_tickets WHERE user_id=? AND request_id=?').get(me.id, raw.requestId);
      }
      const marker = `AuraMC application ${raw.requestId} user ${me.id}`;
      const overwrites = [
        { id: guildId, type: 0, allow: '0', deny: '1024' },
        { id: botId || (await discord('/users/@me')).id, type: 1, allow: String(BigInt(permissions) | 16n), deny: '0' },
        { id: me.id, type: 1, allow: permissions, deny: '0' },
        ...[...new Set(staffRoleIds)].map(id => ({ id, type: 0, allow: permissions, deny: '0' })),
      ];
      if (!record.channel_id) {
        // Recover a channel after a lost response rather than create a duplicate ticket.
        const channels = await discord(`/guilds/${guildId}/channels`);
        if (!Array.isArray(channels)) throw failure(502, 'Kunne ikke kontrollere eksisterende tickets.');
        let channel = channels.find(item => item.topic === marker);
        if (!channel) channel = await discord(`/guilds/${guildId}/channels`, { method: 'POST', headers: { 'X-Audit-Log-Reason': 'AuraMC website application' }, body: JSON.stringify({ name: `ansogning-${data.role}-${data.answers.minecraft}`.toLowerCase(), type: 0, parent_id: categoryId, topic: marker, permission_overwrites: overwrites }) });
        if (!snowflake(channel.id)) throw failure(502, 'Discord returnerede en ugyldig ticket.');
        store.db.prepare('UPDATE application_tickets SET channel_id=? WHERE user_id=? AND request_id=?').run(channel.id, me.id, raw.requestId); record.channel_id = channel.id;
      }
      // Reapply explicit overwrites before publishing any application content. No category roles inherit access.
      await discord(`/channels/${record.channel_id}`, { method: 'PATCH', body: JSON.stringify({ permission_overwrites: overwrites }) });
      const nonce = String(BigInt(`0x${createHash('sha256').update(reference).digest('hex').slice(0, 15)}`));
      const previous = await discord(`/channels/${record.channel_id}/messages?limit=100`);
      if (!Array.isArray(previous)) throw failure(502, 'Kunne ikke kontrollere leveringen af din ansøgning.');
      let message = previous.find(item => item.author?.id === (botId || overwrites[1].id) && item.attachments?.some(file => file.filename === `ansogning-${raw.requestId}.txt`));
      if (!message) {
        const title = `${FORM_ROLES[data.role].title}-ansøgning`, lines = [title, `Discord: ${plain(me.name)} (${me.id})`, `Minecraft-navn (oplyst af ansøger): ${data.answers.minecraft}`, `Reference: ${raw.requestId}`, ''];
        for (const q of FORM_ROLES[data.role].questions) lines.push(q.title, plain(data.answers[q.id]) || 'Ikke udfyldt', '');
        if (data.role === 'vagt') lines.push('Betingelser godkendt både før udfyldning og ved afsendelse:', ...GUARD_TERMS, '');
        const upload = new FormData();
        upload.set('payload_json', JSON.stringify({ content: `<@${me.id}> Din ansøgning er modtaget. AuraMCs team svarer her i ticketen. Du kan også skrive her.`, allowed_mentions: { parse: [], users: [me.id] }, nonce, enforce_nonce: true, embeds: [{ title, color: 11700722, description: 'Hele ansøgningen står i den vedhæftede tekstfil.', fields: [{ name: 'Minecraft', value: data.answers.minecraft, inline: true }, { name: 'Discord', value: `<@${me.id}>`, inline: true }, { name: 'Vagtbetingelser', value: data.role === 'vagt' ? 'Godkendt begge steder.' : 'Ikke relevant.' }], footer: { text: `AuraMC · ${raw.requestId}` } }], attachments: [{ id: 0, filename: `ansogning-${raw.requestId}.txt` }] }));
        upload.set('files[0]', new Blob([lines.join('\n')], { type: 'text/plain; charset=utf-8' }), `ansogning-${raw.requestId}.txt`);
        message = await discord(`/channels/${record.channel_id}/messages`, { method: 'POST', body: upload });
      }
      if (!snowflake(message.id)) throw failure(502, 'Kunne ikke bekræfte leveringen til Discord. Prøv igen med samme ansøgning.');
      store.db.prepare('UPDATE application_tickets SET message_id=? WHERE user_id=? AND request_id=?').run(message.id, me.id, raw.requestId);
      return result();
    } finally { inflight.delete(reference); }
  }
  return { enabled, submit };
}
