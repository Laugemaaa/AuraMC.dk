import { readdir, cp, mkdir, rm } from 'node:fs/promises';
const out = '_site';
await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const name of await readdir('.')) {
  if (/\.(html|css|js)$/.test(name) || name === '.nojekyll') await cp(name, `${out}/${name}`);
}
await cp('assets', `${out}/assets`, { recursive: true });
await mkdir(`${out}/data`);
await cp('data/staff.json', `${out}/data/staff.json`);
console.log('Hjemmesiden er pakket uden botkode, konfiguration eller hemmeligheder.');
