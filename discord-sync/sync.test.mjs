import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRoster, resolveRoles, publicRoster, fetchMembers, discordRequest } from './sync.mjs';
const guildId = '123456789012345678';
const owner = '223456789012345678';
const helper = '323456789012345678';
const officer = '423456789012345678';
const config = { guildId, groups: [
  { id: 'staff', title: 'Staff', roles: [{ name: 'Ejer' }, { name: 'Hjælper' }] },
  { id: 'vagter', title: 'Vagter', roles: [{ id: officer, name: 'Officer' }] }
] };
const roles = [{ id: owner, name: 'Ejer' }, { id: helper, name: 'Hjælper' }, { id: officer, name: 'Officer' }];
const member = (id, roles, extra = {}) => ({ user: { id, username: 'Testperson', email: 'private@example.test' }, roles, ...extra });

test('disabled setup makes no Discord calls and does not invent members', async () => {
  const result = await generateRoster({ ...config, guildId: '' }, { request: () => { throw new Error('must not fetch'); } });
  assert.equal(result.configured, false);
  assert.equal(result.updatedAt, null);
  assert.deepEqual(result.groups.map(group => group.members), [[], []]);
});
test('a configured sync requires a secret and valid guild id', async () => {
  await assert.rejects(generateRoster(config, { enabled: true }), /DISCORD_BOT_TOKEN/);
  await assert.rejects(generateRoster({ ...config, guildId: '' }, { enabled: true, token: 'test' }), /server-ID/);
});
test('ambiguous and deleted roles stop publication; explicit ids disambiguate', () => {
  assert.throws(() => resolveRoles(config, roles.filter(role => role.id !== helper)), /Hjælper/);
  const duplicateRoles = [...roles, { id: '523456789012345678', name: 'Ejer' }];
  assert.throws(() => resolveRoles(config, duplicateRoles), /entydigt/);
  const explicit = structuredClone(config);
  explicit.groups[0].roles[0].id = owner;
  assert.equal(resolveRoles(explicit, duplicateRoles)[0].roles[0].id, owner);
});
test('only matching people are exported once per group, with highest configured role', () => {
  const groups = resolveRoles(config, roles);
  const people = [
    member('623456789012345678', [helper, owner], { nick: 'Alice', deaf: true }),
    member('723456789012345678', [], { nick: 'Not staff' }),
    member('823456789012345678', [owner], { user: { id: '823456789012345678', username: 'Robot', bot: true } }),
    member('923456789012345678', [officer], { nick: 'Bob' }),
    member('623456789012345678', [owner]),
    member('123456789012345679', [helper], { pending: true })
  ];
  const result = publicRoster(groups, people, guildId, '2026-12-06T12:00:00.000Z');
  assert.equal(result.groups[0].members.length, 1);
  assert.equal(result.groups[0].members[0].role, 'Ejer');
  assert.equal(result.groups[0].members[0].name, 'Alice');
  assert.equal(result.groups[1].members[0].name, 'Bob');
  assert.deepEqual(Object.keys(result.groups[0].members[0]).sort(), ['avatar', 'id', 'name', 'role']);
  assert(!JSON.stringify(result).includes('email'));
  assert(!JSON.stringify(result).includes('deaf'));
});
test('a role removal removes the person on the next snapshot', () => {
  const groups = resolveRoles(config, roles);
  const before = publicRoster(groups, [member('623456789012345678', [owner])], guildId);
  const after = publicRoster(groups, [member('623456789012345678', [])], guildId);
  assert.equal(before.groups[0].members.length, 1);
  assert.equal(after.groups[0].members.length, 0);
});
test('guilds over 1000 members paginate using the highest id', async () => {
  const batch = Array.from({ length: 1000 }, (_, i) => member(String(623456789012340000n + BigInt(i)), []));
  const paths = [];
  const result = await fetchMembers(guildId, 'test', async path => {
    paths.push(path);
    return paths.length === 1 ? batch : [member('723456789012345678', [owner])];
  });
  assert.equal(result.length, 1001);
  assert(paths[1].endsWith('after=623456789012340999'));
});
test('Discord authentication failures do not expose secrets or response bodies', async () => {
  await assert.rejects(discordRequest('/test', 'secret-test-token', async () => ({ status: 401, ok: false })), error => {
    assert(!error.message.includes('secret-test-token'));
    return error.message.includes('Bot-tokenet');
  });
});
test('everyone is never accepted as a staff role', () => {
  const unsafe = structuredClone(config);
  unsafe.groups[0].roles = [{ name: '@everyone', id: guildId }];
  assert.throws(() => resolveRoles(unsafe, [{ id: guildId, name: '@everyone' }]), /@everyone/);
});

test('optional roles wait for creation while existing roles still synchronize', () => {
  const optional = structuredClone(config);
  optional.groups[0].roles[1].optional = true;
  const available = roles.filter(role => role.id !== helper).map(role => ({ ...role, name: `│ ${role.name}` }));
  const groups = resolveRoles(optional, available);
  assert.equal(groups[0].roles[1].id, null);
  assert.equal(publicRoster(groups, [member('623456789012345678', [owner])], guildId).groups[0].members.length, 1);
  const later = resolveRoles(optional, roles);
  assert.equal(later[0].roles[1].id, helper);
});
test('optional names never resolve ambiguous matches', () => {
  const optional = structuredClone(config);
  optional.groups[0].roles[0].optional = true;
  assert.throws(() => resolveRoles(optional, [...roles, { id: '523456789012345678', name: '│ Ejer' }]), /entydigt/);
});

test('Discord colors are exported, including enhanced gradients and legacy fallback', async () => {
  const { roleColors } = await import('./sync.mjs');
  assert.deepEqual(roleColors({ colors: { primary_color: 0xff3355, secondary_color: 0x2244ff, tertiary_color: 0x11aaff } }), { color: '#ff3355', secondaryColor: '#2244ff', tertiaryColor: '#11aaff' });
  assert.equal(roleColors({ color: 0x0000ff }).color, '#0000ff');
  assert.equal(roleColors({ color: 0xff0000, colors: { primary_color: 0 } }).color, null);
  assert.equal(roleColors({ color: -1 }).color, null);
  const colored = roles.map(role => ({ ...role, colors: { primary_color: 0x3498db, secondary_color: null, tertiary_color: null } }));
  const snapshot = publicRoster(resolveRoles(config, colored), [member('623456789012345678', [owner])], guildId);
  assert.equal(snapshot.groups[0].roles[0].color, '#3498db');
});
