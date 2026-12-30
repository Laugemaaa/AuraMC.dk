import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {APPLICATION_ROLES,COMMON_QUESTIONS,FINAL_QUESTIONS,roleFromHash,publicFormUrl} from '../application-data.js';
test('application form embeds only public Google responder URLs',()=>{
 assert.equal(publicFormUrl('https://docs.google.com/forms/d/e/test-public-id/viewform?usp=sharing'),'https://docs.google.com/forms/d/e/test-public-id/viewform');
 for(const value of ['javascript:alert(1)','https://evil.example/forms/d/e/id/viewform','https://docs.google.com/forms/d/private-id/edit','https://docs.google.com.evil.example/forms/d/e/id/viewform','http://docs.google.com/forms/d/e/id/viewform','https://user:pass@docs.google.com/forms/d/e/id/viewform'])assert.equal(publicFormUrl(value),null);
 assert.equal(roleFromHash('#bygger'),'bygger');assert.equal(roleFromHash('#__proto__'),'vagt');
});
test('four role forms have unique fields and the expected owner-supplied topics',()=>{
 assert.deepEqual(Object.keys(APPLICATION_ROLES),['vagt','hjaelper','creator','bygger']);
 for(const role of Object.values(APPLICATION_ROLES)){const fields=[...COMMON_QUESTIONS,...role.questions,...FINAL_QUESTIONS];assert.equal(fields.length,new Set(fields.map(q=>q.id)).size);assert.ok(role.requirements.length);}
 assert.ok(APPLICATION_ROLES.hjaelper.questions.some(q=>q.title.includes('andre Minecraft-servere')));
 assert.ok(APPLICATION_ROLES.bygger.requirements.some(q=>q.includes('13 år')));
 assert.ok(APPLICATION_ROLES.creator.questions.some(q=>q.id==='channels'));
 assert.equal(Object.values(APPLICATION_ROLES).some(role=>JSON.stringify(role).includes('Freakyville')),false);
});
test('mail handler restricts recipients and never sends without a registered Google Form event',async()=>{
 const code=await readFile(new URL('../google-forms/Code.gs',import.meta.url),'utf8');const mails=[];
 const context=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:key=>key==='aura_form_vagt'?'trusted-form':null})},Utilities:{formatDate:()=> '30.12.2026 12:00'},MailApp:{sendEmail:mail=>mails.push(mail)}});
 vm.runInContext(code,context);assert.throws(()=>context.sendAuraApplication());
 const answer=(title,value)=>({getItem:()=>({getTitle:()=>title}),getResponse:()=>value});
 const event={source:{getId:()=> 'trusted-form'},response:{getItemResponses:()=>[answer('Dit Minecraft-navn','TestSpiller'),answer('Hvorfor søger du?','En test af indsendelsen.')],getTimestamp:()=>new Date(),getId:()=> 'test-reference'}};
 context.sendAuraApplication(event);assert.equal(mails.length,1);assert.equal(mails[0].to,'help.graze@gmail.com');assert.match(mails[0].subject,/Vagtansøgning/);assert.match(mails[0].body,/En test af indsendelsen/);
 assert.throws(()=>context.sendAuraApplication({...event,source:{getId:()=> 'unknown-form'}}));assert.equal(mails.length,1);
});
