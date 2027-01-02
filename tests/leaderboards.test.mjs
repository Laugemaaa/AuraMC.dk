import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanLeaderboard } from '../hub-data.js';
const row = { uuid: '00000000-0000-0000-0000-000000000001', name: 'AuraTest', value: 2400 };
const snapshot = () => ({ updatedAt: new Date().toISOString(), boards: { guardKills: [], prisonerKills: [], officerKills: [], inspectorKills: [], playtime: [row], minedBlocks: [{ ...row, value: 500 }] } });
test('AuraTop 1.0.1 playtime ticks and mined blocks survive snapshot validation', () => {
  const clean = cleanLeaderboard(snapshot()); assert.equal(clean.boards.playtime[0].value, 2400); assert.equal(clean.boards.minedBlocks[0].value, 500);
  for (const key of ['playtime', 'minedBlocks']) { const raw = snapshot(); raw.boards[key][0] = { ...row, value: -1 }; assert.throws(() => cleanLeaderboard(raw)); }
});
test('older four-category snapshots remain compatible without fabricated extra boards', () => {
  const raw = snapshot(); delete raw.boards.playtime; delete raw.boards.minedBlocks;
  assert.deepEqual(cleanLeaderboard(raw), raw);
});
