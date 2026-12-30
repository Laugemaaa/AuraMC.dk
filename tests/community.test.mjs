import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { Store } from '../community-api/store.mjs';
import { application } from '../community-api/server.mjs';
import { cleanLeaderboard, selectSuggestions } from '../hub-data.js';
const uuid=n=>`00000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const snapshot=(rows=[],time=new Date().toISOString())=>({updatedAt:time,boards:{guardKills:rows,prisonerKills:[],officerKills:[],inspectorKills:[]}});
const idea={title:'Flere muligheder for bandepoint',body:'Tilføj en måde at bruge bandepoint på fælles opgraderinger.',category:'gangs'};
test('leaderboard validates every category, orders ties like AuraTop, and limits to ten',()=>{
  const rows=Array.from({length:15},(_,i)=>({uuid:uuid(i+1),name:`Player_${i}`,value:i===0?99:i}));
  const clean=cleanLeaderboard(snapshot(rows));assert.equal(clean.boards.guardKills.length,10);assert.equal(clean.boards.guardKills[0].name,'Player_0');
  assert.equal(cleanLeaderboard(snapshot([{uuid:uuid(2),name:'B',value:8},{uuid:uuid(1),name:'A',value:8}])).boards.guardKills[0].name,'A');
  for(const row of [{uuid:uuid(1),name:'<script>',value:1},{uuid:'invalid',name:'Player',value:1},{uuid:uuid(1),name:'Player',value:-1},{uuid:uuid(1),name:'Player',value:Infinity},{uuid:uuid(1),name:'Player',value:2**53}])assert.throws(()=>cleanLeaderboard(snapshot([row])));
  assert.throws(()=>cleanLeaderboard(snapshot([rows[0],rows[0]])));assert.throws(()=>cleanLeaderboard({...snapshot(),boards:{guardKills:[]}}));assert.throws(()=>cleanLeaderboard(snapshot([],new Date(Date.now()+999999).toISOString())));
});
test('pending suggestions remain private; votes are unique, reversible and closed after moderation',()=>{
  const store=new Store(':memory:');try{
    store.user('author','Forfatter');store.user('other','Anden spiller');const id=Number(store.create('author',idea));
    assert.equal(store.list().length,0);assert.equal(store.list('other').length,0);assert.equal(store.list('author')[0].status,'pending');assert.equal(store.list('other',true).length,1);
    assert.throws(()=>store.vote('other',id,1));store.status(id,'voting');store.vote('other',id,1);store.vote('other',id,1);assert.equal(store.list()[0].up,1);
    store.vote('other',id,-1);assert.equal(store.list()[0].up,0);assert.equal(store.list()[0].down,1);assert.equal(store.list('other')[0].myVote,-1);
    store.vote('other',id,0);assert.equal(store.list()[0].down,0);store.status(id,'approved');assert.throws(()=>store.vote('other',id,1));assert.throws(()=>store.create('author',idea));
  }finally{store.close();}
});
test('invalid server updates preserve the last valid snapshot',()=>{
  const store=new Store(':memory:');try{const first=snapshot([{uuid:uuid(1),name:'AuraPlayer',value:12}]);store.ingest(first);assert.throws(()=>store.ingest({...first,boards:{}}));assert.throws(()=>store.ingest({...first,updatedAt:'2020-01-01T00:00:00.000Z'}));assert.deepEqual(store.snapshot(),first);}finally{store.close();}
});
test('suggestion sorting and searching preserve author-visible pending entries',()=>{
  const rows=[{id:1,status:'voting',title:'Mere plads',body:'Test',authorName:'Ole',up:4,down:1,createdAt:'2026-01-01'},{id:2,status:'voting',title:'En ny mine',body:'Test',authorName:'Ida',up:8,down:0,createdAt:'2026-01-02'},{id:3,status:'pending',title:'Bandepoint',body:'Test',authorName:'Ole',up:0,down:0,createdAt:'2026-01-03'}];
  assert.equal(selectSuggestions(rows)[0].id,2);assert.equal(selectSuggestions(rows,{status:'all',sort:'newest'})[0].id,3);assert.equal(selectSuggestions(rows,{query:'OLE'})[0].id,1);
});
test('HTTP endpoints require a real session, matching origin, CSRF, admin permission and ingest token',async()=>{
  const store=new Store(':memory:'),secret='test-only-'.repeat(7),site='http://localhost:8781';
  const server=createServer(application({store,siteOrigin:site,apiOrigin:'http://localhost:8782',adminIds:['staff'],ingestToken:secret}));server.listen(0,'127.0.0.1');await once(server,'listening');const base=`http://127.0.0.1:${server.address().port}`;
  const req=(path,body,headers={})=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Origin:site,...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
  try{
    const guest=await(await req('/api/session')).json();assert.equal(guest.user,null);assert.equal(guest.loginEnabled,false);assert.equal((await req('/api/suggestions',idea)).status,401);
    assert.equal((await req('/api/suggestions',idea,{Origin:'https://evil.example'})).status,403);
    store.user('member','Member');store.user('staff','Admin');
    for(const id of ['member','staff'])store.db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(createHash('sha256').update(id+'-token').digest('hex'),id,id+'-csrf',Date.now()+60000);
    const member={Cookie:'aura_session=member-token','X-CSRF-Token':'member-csrf'},staff={Cookie:'aura_session=staff-token','X-CSRF-Token':'staff-csrf'};
    assert.equal((await req('/api/suggestions',idea,{Cookie:member.Cookie})).status,403);
    const create=await req('/api/suggestions',idea,member);assert.equal(create.status,201);const{id}=await create.json();
    assert.equal((await(await req('/api/suggestions')).json()).suggestions.length,0);
    assert.equal((await req(`/api/suggestions/${id}/status`,{status:'voting'},member)).status,403);
    assert.equal((await req(`/api/suggestions/${id}/status`,{status:'voting'},staff)).status,200);
    assert.equal((await req(`/api/suggestions/${id}/vote`,{direction:1},member)).status,200);
    assert.equal((await req('/api/leaderboards/ingest',snapshot())).status,401);
    assert.equal((await req('/api/leaderboards/ingest',snapshot(),{Authorization:`Bearer ${secret}`})).status,200);
    assert.ok((await(await req('/api/leaderboards')).json()).updatedAt);
    const logout=await req('/api/logout',{},member);assert.equal(logout.status,200);assert.equal((await req(`/api/suggestions/${id}/vote`,{direction:1},member)).status,401);
  }finally{await new Promise(resolve=>server.close(resolve));store.close();}
});
test('Discord callback binds one-time state to a browser and persists only a local session',async()=>{
  const store=new Store(':memory:'),calls=[];
  const server=createServer(application({store,siteOrigin:'http://localhost:8781',apiOrigin:'http://localhost:8782',clientId:'client',clientSecret:'test-only-secret',fetchDiscord:async(url)=>{calls.push(url);return new Response(JSON.stringify(url.includes('token')?{access_token:'test-only-access'}:{id:'123456789012345678',username:'AuraUser'}));}}));
  server.listen(0,'127.0.0.1');await once(server,'listening');const base=`http://127.0.0.1:${server.address().port}`;
  try{
    const start=await fetch(base+'/auth/discord',{redirect:'manual'}),location=new URL(start.headers.get('location')),state=location.searchParams.get('state'),oauth=start.headers.get('set-cookie').split(';')[0];
    assert.equal((await(await fetch(base+'/api/session')).json()).loginEnabled,true);assert.equal(location.origin,'https://discord.com');assert.equal(location.searchParams.get('scope'),'identify');
    const invalid=await fetch(base+`/auth/callback?state=${state}&code=x`,{redirect:'manual'});assert.match(invalid.headers.get('location'),/login=failed/);assert.equal(calls.length,0);
    const valid=await fetch(base+`/auth/callback?state=${state}&code=x`,{redirect:'manual',headers:{Cookie:oauth}});assert.equal(valid.headers.get('location'),'http://localhost:8781/suggestions.html');assert.equal(calls.length,2);
    const cookies=valid.headers.getSetCookie();assert.ok(cookies.find(c=>c.startsWith('aura_session=')&&c.includes('HttpOnly')&&c.includes('SameSite=Lax')));
    const repeat=await fetch(base+`/auth/callback?state=${state}&code=x`,{redirect:'manual',headers:{Cookie:oauth}});assert.match(repeat.headers.get('location'),/login=failed/);assert.equal(calls.length,2);
    const sessionCookie=cookies.find(c=>c.startsWith('aura_session=')).split(';')[0];const session=await(await fetch(base+'/api/session',{headers:{Cookie:sessionCookie}})).json();assert.equal(session.user.name,'AuraUser');assert.ok(session.csrf);assert.equal(JSON.stringify(session).includes('test-only-access'),false);
  }finally{await new Promise(resolve=>server.close(resolve));store.close();}
});
