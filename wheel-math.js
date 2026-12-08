export const TAU = Math.PI * 2;
export const normalizeAngle = angle => ((angle % TAU) + TAU) % TAU;
export function parseEntries(value) {
  return value.split(/\r?\n/).map(name => name.trim().slice(0, 80)).filter(Boolean).slice(0, 200);
}
export function randomIndex(count, random = array => crypto.getRandomValues(array)) {
  if (!Number.isInteger(count) || count < 1 || count > 200) throw new RangeError('Invalid field count');
  const limit = Math.floor(4294967296 / count) * count;
  const sample = new Uint32Array(1);
  do { random(sample); } while (sample[0] >= limit);
  return sample[0] % count;
}
export function spinDestination(rotation, index, count) {
  const target = normalizeAngle(-(index + .5) * TAU / count);
  return rotation + 6 * TAU + normalizeAngle(target - normalizeAngle(rotation));
}
export function winnerAtRotation(rotation, count) {
  return Math.floor(normalizeAngle(-rotation) / (TAU / count)) % count;
}
