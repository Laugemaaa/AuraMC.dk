import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const snowflake = value => typeof value === 'string' && /^\d{17,20}$/.test(value);
const normalized = value => value.normalize('NFKC').trim().replace(/^│\s*/, '').toLocaleLowerCase('da-DK');

export function validateConfig(config, requireGuild = true) {
  if (requireGuild && !snowflake(config.guildId)) throw new Error('Tilføj et gyldigt Discord-server-ID i discord-sync/config.json.');
  if (!Array.isArray(config.groups) || config.groups.length !== 2) throw new Error('Konfigurationen skal have Staff og Vagter.');
  const groupIds = new Set();
  for (const group of config.groups) {
    if (!['staff', 'vagter'].includes(group.id) || groupIds.has(group.id)) throw new Error('Hver gruppe skal have et unikt id: staff eller vagter.');
    groupIds.add(group.id);
    if (!Array.isArray(group.roles) || !group.roles.length) throw new Error(`Gruppen ${group.id} mangler roller.`);
    for (const role of group.roles) {
      if (typeof role.name !== 'string' || !role.name.trim()) throw new Error('En rolle mangler navn.');
      if (role.id !== undefined && !snowflake(role.id)) throw new Error(`Rolle-ID er ugyldigt for ${role.name}.`);
      if (role.id === config.guildId) throw new Error('@everyone kan ikke bruges som staffrolle.');
    }
  }
  return config;
}

export function roleColors(role) {
  const hex = value => Number.isInteger(value) && value > 0 && value <= 0xffffff
    ? `#${value.toString(16).padStart(6, '0')}` : null;
  return {
    color: hex(role.colors?.primary_color ?? role.color),
    secondaryColor: hex(role.colors?.secondary_color),
    tertiaryColor: hex(role.colors?.tertiary_color)
  };
}

export function resolveRoles(config, discordRoles) {
  validateConfig(config);
  return config.groups.map(group => ({
    id: group.id,
    title: group.title,
    roles: group.roles.map(role => {
      const matches = discordRoles.filter(candidate => role.id ? candidate.id === role.id : normalized(candidate.name) === normalized(role.name));
      if (matches.length === 0 && role.optional === true && !role.id) {
        return { id: null, name: role.name, color: null, secondaryColor: null, tertiaryColor: null };
      }
      if (matches.length !== 1) throw new Error(`Rollen "${role.name}" findes ikke entydigt. Tilføj dens Discord-rolle-ID i config.json.`);
      if (matches[0].id === config.guildId) throw new Error('@everyone kan ikke bruges som staffrolle.');
      return { id: matches[0].id, name: role.name, ...roleColors(matches[0]) };
    })
  }));
}

function avatarFor(member, guildId) {
  const user = member.user;
  const validHash = value => typeof value === 'string' && /^(a_)?[a-f0-9]{16,64}$/.test(value);
  if (validHash(member.avatar)) return `https://cdn.discordapp.com/guilds/${guildId}/users/${user.id}/avatars/${member.avatar}.webp?size=128`;
  if (validHash(user.avatar)) return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.webp?size=128`;
  const avatar = user.discriminator && user.discriminator !== '0' ? Number(user.discriminator) % 5 : Number((BigInt(user.id) >> 22n) % 6n);
  return `https://cdn.discordapp.com/embed/avatars/${avatar}.png`;
}

export function publicRoster(groups, members, guildId, updatedAt = new Date().toISOString()) {
  return {
    version: 1,
    configured: true,
    updatedAt,
    groups: groups.map(group => {
      const seen = new Set();
      const visible = [];
      for (const member of members) {
        if (!member.user || !snowflake(member.user.id) || member.user.bot || member.pending || seen.has(member.user.id)) continue;
        const index = group.roles.findIndex(role => Array.isArray(member.roles) && member.roles.includes(role.id));
        if (index < 0) continue;
        seen.add(member.user.id);
        visible.push({
          id: member.user.id,
          name: String(member.nick || member.user.global_name || member.user.username || 'Discord-medlem').slice(0, 100),
          role: group.roles[index].name,
          avatar: avatarFor(member, guildId),
          order: index
        });
      }
      visible.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'da'));
      return { id: group.id, title: group.title, roles: group.roles.map(role => ({ name: role.name, color: role.color || null, secondaryColor: role.secondaryColor || null, tertiaryColor: role.tertiaryColor || null })), members: visible.map(({ order, ...member }) => member) };
    })
  };
}

export function unconfiguredRoster(config) {
  validateConfig(config, false);
  return { version: 1, configured: false, updatedAt: null, groups: config.groups.map(group => ({ id: group.id, title: group.title, roles: group.roles.map(role => ({ name: role.name, color: null, secondaryColor: null, tertiaryColor: null })), members: [] })) };
}

export async function discordRequest(path, token, fetcher = fetch) {
  for (let attempt = 0; attempt < 4; attempt++) {
    let response;
    try {
      response = await fetcher(`https://discord.com/api/v10${path}`, {
        headers: { Authorization: `Bot ${token}`, 'User-Agent': 'AuraMC-StaffSync (https://github.com/Laugemaaa/AuraMC.dk, 1.0)' },
        signal: AbortSignal.timeout(15000)
      });
    } catch { throw new Error('Discord kunne ikke kontaktes. Den nuværende hjemmeside bliver bevaret.'); }
    if (response.status === 429) {
      const body = await response.json();
      const seconds = Number(body.retry_after);
      if (!Number.isFinite(seconds) || seconds < 0 || seconds > 15 || attempt === 3) throw new Error('Discord har midlertidigt begrænset forespørgslerne. Prøv senere.');
      await new Promise(resolve => setTimeout(resolve, Math.ceil(seconds * 1000) + 100));
      continue;
    }
    if (!response.ok) {
      if (response.status === 401) throw new Error('Bot-tokenet blev afvist. Kontrollér GitHub-hemmeligheden DISCORD_BOT_TOKEN.');
      if (response.status === 403) throw new Error('Discord nægtede adgang. Kontrollér at botten er på serveren og har Server Members Intent aktiveret.');
      throw new Error(`Discord svarede med HTTP ${response.status}. Ingen nye medlemsdata offentliggøres.`);
    }
    return response.json();
  }
}

export async function fetchMembers(guildId, token, request = discordRequest) {
  const members = [];
  let after = '0';
  for (let page = 0; page < 500; page++) {
    const batch = await request(`/guilds/${guildId}/members?limit=1000&after=${after}`, token);
    if (!Array.isArray(batch)) throw new Error('Discord returnerede et ugyldigt medlemsformat.');
    members.push(...batch);
    if (batch.length < 1000) return members;
    const ids = batch.map(member => member.user?.id);
    if (ids.some(id => !snowflake(id))) throw new Error('Discord returnerede et ugyldigt medlems-ID.');
    const lastId = ids.reduce((max, id) => BigInt(id) > BigInt(max) ? id : max, after);
    if (BigInt(lastId) <= BigInt(after)) throw new Error('Medlemssynkroniseringen kunne ikke gå videre til næste side.');
    after = lastId;
  }
  throw new Error('For mange medlemssider. Ingen ufuldstændig liste offentliggøres.');
}

export async function generateRoster(config, { enabled = false, token = '', request = discordRequest } = {}) {
  if (!enabled) return unconfiguredRoster(config);
  validateConfig(config);
  if (!token.trim()) throw new Error('Tilføj DISCORD_BOT_TOKEN som en GitHub Actions-hemmelighed.');
  const roles = await request(`/guilds/${config.guildId}/roles`, token);
  if (!Array.isArray(roles)) throw new Error('Discord returnerede et ugyldigt rolleformat.');
  const groups = resolveRoles(config, roles);
  const pending = groups.flatMap(group => group.roles.filter(role => !role.id).map(role => role.name));
  if (pending.length) console.warn(`Roller som endnu ikke er oprettet: ${pending.join(', ')}.`);
  const members = await fetchMembers(config.guildId, token, request);
  return publicRoster(groups, members, config.guildId);
}

async function main() {
  const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
  const roster = await generateRoster(config, { enabled: process.env.DISCORD_STAFF_SYNC_ENABLED === 'true', token: process.env.DISCORD_BOT_TOKEN || '' });
  const output = resolve(process.env.STAFF_OUTPUT_PATH || 'data/staff.json');
  await mkdir(dirname(output), { recursive: true });
  await writeFile(`${output}.tmp`, `${JSON.stringify(roster, null, 2)}\n`);
  await rename(`${output}.tmp`, output);
  console.log(roster.configured ? 'Staff-oversigten er synkroniseret. Kun udvalgte offentlige profilfelter er gemt.' : 'Discord er ikke tilkoblet endnu. Viser opsætningsstatus på siden.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
