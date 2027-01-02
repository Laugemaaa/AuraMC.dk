export const METRICS = {
  playtime: { title: 'Mest aktive spillere', label: 'Spilletid', unit: 'ticks', optional: true },
  minedBlocks: { title: 'Flest mined blocks', label: 'Mined blocks', unit: 'blocks', optional: true },
  guardKills: { title: 'Flest vagtkills', label: 'Vagtkills', unit: 'kills', field: 'vagt' },
  prisonerKills: { title: 'Flest fangekills', label: 'Fangekills', unit: 'kills', field: 'fange' },
  officerKills: { title: 'Flest officerkills', label: 'Officerkills', unit: 'kills', field: 'officer' },
  inspectorKills: { title: 'Flest inspektørkills', label: 'Inspektørkills', unit: 'kills', field: 'inspektoer' },
  gangLevel: { title: 'Bandelevel', label: 'Bandelevel', unit: 'level', comingSoon: true },
};
export const STATUSES = { pending: 'Afventer staff', voting: 'Til afstemning', approved: 'Godkendt', rejected: 'Afvist' };
export const CATEGORIES = { gameplay: 'Gameplay', gangs: 'Bander', guards: 'Vagter', other: 'Andet' };
export function cleanLeaderboard(raw) {
  if (!raw || typeof raw !== 'object' || !raw.boards || typeof raw.boards !== 'object') throw new Error('Ugyldige serverdata.');
  const boards = {};
  for (const [key, metric] of Object.entries(METRICS)) {
    if (metric.comingSoon) continue;
    if (metric.optional && raw.boards[key] === undefined) continue;
    if (!Array.isArray(raw.boards[key])) throw new Error('En topliste mangler.');
    const ids = new Set();
    boards[key] = raw.boards[key].map(row => {
      if (!row || typeof row.name !== 'string' || !/^[a-zA-Z0-9_]{1,16}$/.test(row.name) || typeof row.uuid !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(row.uuid) || !Number.isSafeInteger(row.value) || row.value < 0 || ids.has(row.uuid.toLowerCase())) throw new Error('Ugyldig spillerstatistik.');
      ids.add(row.uuid.toLowerCase());
      return { uuid: row.uuid.toLowerCase(), name: row.name, value: row.value };
    }).sort((a,b) => b.value-a.value || a.uuid.localeCompare(b.uuid)).slice(0,10);
  }
  if (!Number.isFinite(Date.parse(raw.updatedAt)) || Date.parse(raw.updatedAt) > Date.now()+300000) throw new Error('Ugyldigt opdateringstidspunkt.');
  return { updatedAt: new Date(raw.updatedAt).toISOString(), boards };
}
export function selectSuggestions(rows, {status='voting', query='', sort='popular'}={}) {
  const term = query.trim().toLocaleLowerCase('da');
  return rows.filter(row => (status === 'all' || row.status === status) && `${row.title} ${row.body} ${row.authorName}`.toLocaleLowerCase('da').includes(term))
    .sort(sort === 'newest' ? (a,b) => b.createdAt.localeCompare(a.createdAt) || b.id-a.id : (a,b) => (b.up-b.down)-(a.up-a.down) || b.createdAt.localeCompare(a.createdAt) || b.id-a.id);
}
