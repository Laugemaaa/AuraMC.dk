import { readFile,writeFile } from 'node:fs/promises';
import { APPLICATION_ROLES, COMMON_QUESTIONS, FINAL_QUESTIONS } from '../application-data.js';
const template=await readFile(new URL('./Code.template.gs',import.meta.url),'utf8');
const code=template.replace('__ROLES__',JSON.stringify(APPLICATION_ROLES,null,2)).replace('__COMMON__',JSON.stringify(COMMON_QUESTIONS,null,2)).replace('__FINAL__',JSON.stringify(FINAL_QUESTIONS,null,2));
await writeFile(new URL('./Code.gs',import.meta.url),code);
console.log('Google Forms-opsætningen er genereret. Der er ikke oprettet formularer eller sendt mails.');
