import { API, el, empty, request, number } from './hub-client.js';
import { METRICS, cleanLeaderboard } from './hub-data.js';
let metric='guardKills', snapshot=null, error=false, loading=true, inFlight=false;
const podium=document.querySelector('#podium'), results=document.querySelector('#ranking-results'), search=document.querySelector('#ranking-search');
const trophy='♜';
function avatar(row, body=false) {
  const image=el('img',body?'podium-avatar':'rank-avatar');
  image.src=`https://mc-heads.net/${body?'body':'avatar'}/${row.uuid}/${body?'120':'40'}`;image.alt='';image.width=body?60:36;image.height=body?120:36;image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
  image.addEventListener('error',()=>image.replaceWith(el('span',body?'podium-emblem':'rank-avatar',row.name.slice(0,2).toUpperCase())),{once:true});return image;
}
function render(onlyResults=false) {
  const meta=METRICS[metric], rows=snapshot?.boards[metric] || [];
  if(!onlyResults) {
  document.querySelector('#ranking-title').textContent=meta.title;
  document.querySelector('#ranking-list-title').textContent='Top 10.';
  search.placeholder='Find en spiller…';search.disabled=Boolean(meta.comingSoon);
  podium.replaceChildren();
  if(meta.comingSoon) {
    podium.append(empty('Bandelevel kommer snart','Her kommer listen over serverens højeste bandelevels.',trophy));podium.classList.add('coming-soon');
    results.replaceChildren(empty('Vi gør plads til banderne','Bandelevel bliver tilføjet, når systemet er klar.',trophy));results.setAttribute('aria-busy','false');return;
  }
  podium.classList.remove('coming-soon');
  for(const rank of [2,1,3]) {
    const row=rows[rank-1],place=el('div',`podium-place place-${rank}`),person=el('div','podium-person'),block=el('div','podium-block');
    person.append(row?avatar(row,true):el('span','podium-emblem',rank===1?'♛':String(rank)));
    person.append(el('strong','',row?row.name:'Pladsen er ledig'),el('small','',row?`${number(row.value)} ${meta.unit}`:'Afventer serverdata'));
    block.append(el('span','',`#${rank}`),el('small','',rank===1?'FØRSTEPLADS':rank===2?'ANDENPLADS':'TREDJEPLADS'));place.append(person,block);podium.append(place);
  }
  }
  results.replaceChildren();results.setAttribute('aria-busy',String(loading));
  if(loading) {results.append(empty('Henter toplisten…','Tallene bliver læst fra AuraTop.'));return;}
  if(!snapshot) {results.append(empty(error?'Kunne ikke hente tallene':'Toplisten venter på serveren',error?'Prøv igen om lidt. Listen opdaterer automatisk, når forbindelsen er tilbage.':'AuraTop er valgt som kilde. Spillere og kills vises, når serveren er koblet til.',trophy));return;}
  if(!rows.length) {results.append(empty('Ingen kills på listen endnu','Listen opdaterer automatisk, når AuraTop har registreret tal.',trophy));return;}
  const query=search.value.trim().toLowerCase(), visible=rows.map((row,index)=>({...row,rank:index+1})).filter(row=>row.name.toLowerCase().includes(query));
  if(!visible.length){results.append(empty('Ingen spillere fundet','Prøv et andet spillernavn.'));return;}
  for(const row of visible) {
    const line=el('div','rank-row'),name=el('div','rank-name',row.name),bar=el('div','rank-bar'),fill=el('span');
    name.append(el('small','',meta.label));fill.style.width=`${rows[0].value?row.value/rows[0].value*100:0}%`;bar.append(fill);
    line.append(el('span','rank-number',`#${row.rank}`),avatar(row),name,bar,el('span','rank-value',`${number(row.value)} ${meta.unit}`));results.append(line);
  }
}
function updatedLabel() {
  const node=document.querySelector('#leaderboard-updated');
  if(!snapshot){node.textContent=error?'Forbindelsen er afbrudt':'Afventer serverdata';return;}
  const age=Math.max(0,Date.now()-Date.parse(snapshot.updatedAt)), date=new Intl.DateTimeFormat('da-DK',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(snapshot.updatedAt));
  node.textContent=`${error||age>180000?'Senest modtaget':'Opdateret'} ${date}`;node.title=age>180000?'Serveren har ikke sendt nye tal i over tre minutter.':'Tallene stammer fra AuraTop på Minecraft-serveren.';
}
async function load() {
  if(inFlight)return;inFlight=true;const previous=JSON.stringify(snapshot), wasLoading=loading, previousError=error;
  try {const raw=API?await request('/leaderboards'):await fetch('data/leaderboards.json',{cache:'no-store',signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error();return r.json();});snapshot=raw.updatedAt?cleanLeaderboard(raw):null;error=false;}
  catch{error=true;}finally{inFlight=false;loading=false;updatedLabel();if(wasLoading||previousError!==error||previous!==JSON.stringify(snapshot))render();}
}
document.querySelectorAll('[data-metric]').forEach(button=>button.addEventListener('click',()=>{metric=button.dataset.metric;document.querySelectorAll('[data-metric]').forEach(tab=>{const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-pressed',String(active));});render();}));
search.addEventListener('input',()=>render(true));
// One request per minute while visible; no animation frame or background polling.
setInterval(()=>{if(!document.hidden)load();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
render();load();
