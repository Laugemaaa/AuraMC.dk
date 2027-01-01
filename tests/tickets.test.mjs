import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createHash, randomUUID } from 'node:crypto';
import { Store } from '../community-api/store.mjs';
import { application } from '../community-api/server.mjs';
import { ticketService } from '../community-api/tickets.mjs';
import { validateApplication } from '../application-forms.js';

const ids = { guild: '111111111111111111', category: '222222222222222222', staff: '333333333333333333', bot: '444444444444444444', user: '555555555555555555', channel: '666666666666666666', message: '777777777777777777' };
const data = (role = 'vagt') => ({ requestId: randomUUID(), role, termsAccepted: true, termsConfirmed: true, answers: { minecraft: 'AuraTest', age: '16', servers: 'erfaring '.repeat(45), experience: 'Jeg kender reglerne.', motivation: 'motivation '.repeat(25), extra: 'Nej' } });
function fixture({ loseChannel = false, loseMessage = false, member = true } = {}) {
  const calls = [], channels = [], messages = [], store = new Store(':memory:');
  store.user(ids.user, 'BekræftetDiscord');
  const fetchDiscord = async (url, options = {}) => {
    const path = new URL(url).pathname.replace('/api/v10', ''), method = options.method || 'GET';
    calls.push({ path, method, options });
    assert.equal(options.headers.Authorization, 'Bot local-test-token');
    const reply = value => new Response(JSON.stringify(value));
    if (path === `/guilds/${ids.guild}/members/${ids.user}`) return member ? reply({ user: { id: ids.user } }) : new Response('{}', { status: 404 });
    if (path === `/channels/${ids.category}`) return reply({ id: ids.category, guild_id: ids.guild, type: 4 });
    if (path === '/users/@me') return reply({ id: ids.bot, bot: true });
    if (path === `/guilds/${ids.guild}/channels` && method === 'GET') return reply(channels);
    if (path === `/guilds/${ids.guild}/channels` && method === 'POST') { const channel = { ...JSON.parse(options.body), id: ids.channel }; channels.push(channel); if (loseChannel) { loseChannel = false; throw new Error('lost response'); } return reply(channel); }
    if (path === `/channels/${ids.channel}` && method === 'PATCH') { Object.assign(channels[0], JSON.parse(options.body)); return reply(channels[0]); }
    if (path === `/channels/${ids.channel}/messages` && method === 'GET') return reply(messages);
    if (path === `/channels/${ids.channel}/messages` && method === 'POST') {
      assert.ok(options.body instanceof FormData); const payload = JSON.parse(options.body.get('payload_json')); const text = await options.body.get('files[0]').text();
      const message = { id: ids.message, author: { id: ids.bot }, attachments: [{ filename: payload.attachments[0].filename }], payload, text }; messages.push(message);
      if (loseMessage) { loseMessage = false; throw new Error('lost response'); } return reply(message);
    }
    throw new Error(`Unexpected Discord call: ${method} ${path}`);
  };
  const config = { store, botToken: 'local-test-token', guildId: ids.guild, categoryId: ids.category, staffRoleIds: [ids.staff], fetchDiscord };
  return { store, calls, channels, messages, config, service: ticketService(config) };
}
test('guard forms enforce both consent checkboxes, Minecraft name and word limits on the server', () => {
  const value = data(); assert.equal(validateApplication(value).role, 'vagt');
  assert.throws(() => validateApplication({ ...value, termsConfirmed: false }), /begge/);
  assert.throws(() => validateApplication({ ...value, termsAccepted: false }), /begge/);
  assert.throws(() => validateApplication({ ...value, answers: { ...value.answers, servers: 'kort svar' } }), /45 ord/);
  assert.throws(() => validateApplication({ ...value, answers: { ...value.answers, motivation: 'kort svar' } }), /25 ord/);
  assert.throws(() => validateApplication({ ...value, answers: { ...value.answers, minecraft: '<@everyone>' } }), /Minecraft/);
  assert.throws(() => validateApplication({ ...value, role: '__proto__' }), /gyldig/);
});
test('tickets deny everyone, allow only applicant, bot and configured staff, and use authenticated identity', async () => {
  const f = fixture(); try {
    const value = data(); value.answers.discord = 'forged-user';
    const result = await f.service.submit({ id: ids.user, name: 'BekræftetDiscord' }, value);
    assert.equal(result.ticketUrl, `https://discord.com/channels/${ids.guild}/${ids.channel}`);
    assert.equal(f.channels.length, 1); const overwrites = f.channels[0].permission_overwrites;
    assert.deepEqual(overwrites.map(x => x.id), [ids.guild, ids.bot, ids.user, ids.staff]);
    assert.equal(overwrites[0].deny, '1024'); assert.equal(overwrites[0].allow, '0');
    for (const overwrite of overwrites.slice(1)) assert.ok((BigInt(overwrite.allow) & 3072n) === 3072n);
    assert.equal(f.messages.length, 1); const message = f.messages[0];
    assert.match(message.text, /BekræftetDiscord/); assert.equal(message.text.includes('forged-user'), false);
    assert.match(message.text, /Betingelser godkendt/); assert.match(message.text, /erfaring/);
    assert.deepEqual(message.payload.allowed_mentions, { parse: [], users: [ids.user] });
    const again = await f.service.submit({ id: ids.user, name: 'BekræftetDiscord' }, value);
    assert.deepEqual(again, result); assert.equal(f.messages.length, 1); assert.equal(f.channels.length, 1);
    await assert.rejects(() => f.service.submit({ id: ids.user, name: 'BekræftetDiscord' }, { ...value, answers: { ...value.answers, age: '17' } }), /allerede under behandling/);
  } finally { f.store.close(); }
});
for (const stage of ['channel', 'message']) test(`retry recovers a lost ${stage} response without duplicate channels or messages`, async () => {
  const f = fixture(stage === 'channel' ? { loseChannel: true } : { loseMessage: true }); try {
    const value = data(), me = { id: ids.user, name: 'Bruger' };
    await assert.rejects(() => f.service.submit(me, value), /Discord/);
    const restarted = ticketService(f.config); await restarted.submit(me, value);
    assert.equal(f.channels.length, 1); assert.equal(f.messages.length, 1);
  } finally { f.store.close(); }
});
test('tickets require guild membership and refuse missing staff-role configuration', async () => {
  const f = fixture({ member: false }); try {
    await assert.rejects(() => f.service.submit({ id: ids.user, name: 'Bruger' }, data()), /medlem/);
    assert.equal(f.channels.length, 0);
    assert.equal(ticketService({ ...f.config, staffRoleIds: [ids.guild] }).enabled, false);
    assert.equal(ticketService({ ...f.config, staffRoleIds: [] }).enabled, false);
  } finally { f.store.close(); }
});
test('application endpoint requires session, exact Origin and CSRF before any Discord call', async () => {
  const f = fixture(), siteOrigin = 'http://localhost:8781';
  const server = createServer(application({ ...f.config, siteOrigin, apiOrigin: 'http://localhost:8782' })); server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`, value = data();
  const send = headers => fetch(base + '/api/applications', { method: 'POST', headers: { Origin: siteOrigin, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(value) });
  try {
    assert.equal((await send({})).status, 401);
    f.store.db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(createHash('sha256').update('test-cookie').digest('hex'), ids.user, 'csrf', Date.now() + 60000);
    assert.equal((await send({ Cookie: 'aura_session=test-cookie' })).status, 403);
    assert.equal((await send({ Cookie: 'aura_session=test-cookie', 'X-CSRF-Token': 'csrf', Origin: 'https://other.example' })).status, 403);
    assert.equal(f.calls.length, 0);
    assert.equal((await send({ Cookie: 'aura_session=test-cookie', 'X-CSRF-Token': 'csrf' })).status, 201);
    assert.equal(f.channels.length, 1);
  } finally { await new Promise(resolve => server.close(resolve)); f.store.close(); }
});
test('Discord login returns to the application tab and rejects off-site return URLs', async () => {
  for (const [returnTo, expected] of [['/applications.html#vagt', '/applications.html#vagt'], ['https://other.example/', '/suggestions.html']]) {
    const store = new Store(':memory:');
    const server = createServer(application({ store, siteOrigin: 'http://localhost:8781', apiOrigin: 'http://localhost:8782', clientId: 'test-client', clientSecret: 'test-secret', fetchDiscord: async url => new Response(JSON.stringify(url.includes('token') ? { access_token: 'test-access' } : { id: ids.user, username: 'AuraTest' })) }));
    server.listen(0, '127.0.0.1'); await once(server, 'listening'); const base = `http://127.0.0.1:${server.address().port}`;
    try { const start = await fetch(`${base}/auth/discord?return=${encodeURIComponent(returnTo)}`, { redirect: 'manual' }); const state = new URL(start.headers.get('location')).searchParams.get('state'); const response = await fetch(`${base}/auth/callback?state=${state}&code=test`, { redirect: 'manual', headers: { Cookie: start.headers.get('set-cookie').split(';')[0] } }); assert.equal(response.headers.get('location'), 'http://localhost:8781' + expected); }
    finally { await new Promise(resolve => server.close(resolve)); store.close(); }
  }
});
