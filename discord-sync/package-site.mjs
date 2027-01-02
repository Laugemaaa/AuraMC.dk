import { readdir, cp, mkdir, rm } from 'node:fs/promises';
const out = '_site';
await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const name of await readdir('.')) {
  if (/\.(html|css|js)$/.test(name) || name === '.nojekyll') await cp(name, `${out}/${name}`);
}
await cp('assets', `${out}/assets`, { recursive: true });
await mkdir(`${out}/data`);
for (const name of ['staff.json', 'leaderboards.json']) await cp(`data/${name}`, `${out}/data/${name}`);
console.log('Hjemmesiden er pakket uden botkode, konfiguration eller hemmeligheder.');
