import { API, el, empty, request, number } from './hub-client.js';
import { STATUSES, CATEGORIES, selectSuggestions } from './hub-data.js';
let session=null,rows=[],status='voting',busy=false;
const account=document.querySelector('#account-box'), form=document.querySelector('#suggestion-form'), list=document.querySelector('#suggestion-list'), feedback=document.querySelector('#form-feedback');
function accountBox() {
  account.replaceChildren();form.hidden=!session?.user;
  if(session?.user){const box=el('div','signed-in',`Logget ind som ${session.user.name}`),out=el('button','quiet-button','Log ud');out.type='button';out.onclick=async()=>{out.disabled=true;try{await request('/logout',{method:'POST',csrf:session.csrf});session=null;rows=[];await boot();}catch(e){out.disabled=false;out.textContent=e.message;}};box.append(out);account.append(box);return;}
  const loginReady=Boolean(API&&session?.loginEnabled);
  const box=el('div','account-message');box.append(el('strong','',loginReady?'Log ind for at være med':'Indtil videre: send på Discord'),el('p','',loginReady?'Brug din Discord-konto til at sende forslag og stemme.':'Vi kobler forslag og afstemninger til hjemmesiden. Du kan allerede nu sende din idé på vores Discord.'));
  const login=el('a',`primary wide ${loginReady?'discord-login':''}`,loginReady?'Log ind med Discord':'Send din idé på Discord');login.href=loginReady?`${API}/auth/discord`:'https://discord.gg/AR5wY88bUj';if(!loginReady){login.target='_blank';login.rel='noopener noreferrer';}box.append(login);account.append(box);
  if(new URLSearchParams(location.search).has('login'))account.append(el('p','error-text','Discord-login blev ikke gennemført. Prøv igen.'));
}
function render() {
  list.replaceChildren();list.setAttribute('aria-busy','false');
  const pending=rows.filter(row=>row.status==='pending');
  if(session?.user&&pending.length)list.append(el('p','list-notice',session.user.admin?`${pending.length} forslag afventer staff. De vises under Alle.`:`${pending.length} af dine forslag afventer staff. Du kan se dem under Alle.`));
  for(const key of ['voting','approved','rejected','all'])document.querySelector(`[data-count="${key}"]`).textContent=number(key==='all'?rows.length:rows.filter(r=>r.status===key).length);
  document.querySelector('#suggestion-total').textContent=number(rows.length);
  const shown=selectSuggestions(rows,{status,query:document.querySelector('#suggestion-search').value,sort:document.querySelector('#suggestion-sort').value});
  if(!shown.length){const isSearch=Boolean(document.querySelector('#suggestion-search').value.trim());list.append(empty(isSearch?'Ingen forslag fundet':status==='voting'?'Ingen forslag til afstemning endnu':'Der er ikke noget her endnu',isSearch?'Prøv en anden søgning.':status==='voting'?'Når staff har læst et forslag, kan det blive lagt herind, så alle kan stemme.':'Forslag bliver vist her, når de får denne status.','+'));return;}
  for(const row of shown){
    const card=el('article','suggestion-card'),meta=el('div','suggestion-meta'),time=el('time','',new Intl.DateTimeFormat('da-DK',{day:'numeric',month:'short'}).format(new Date(row.createdAt)));time.dateTime=row.createdAt;
    meta.append(el('span',`status-badge status-${row.status}`,STATUSES[row.status]),time);
    const bottom=el('div','suggestion-card-bottom'),votes=el('div','vote-controls');
    for(const [direction,symbol,count]of [[1,'↑',row.up],[-1,'↓',row.down]]){
      const button=el('button','vote-button',`${symbol} ${number(count)}`);button.type='button';button.setAttribute('aria-label',`${direction===1?'Stem for':'Stem imod'}: ${row.title}`);button.setAttribute('aria-pressed',String(row.myVote===direction));button.disabled=!session?.user||row.status!=='voting';button.title=!session?.user?'Log ind med Discord for at stemme':row.status!=='voting'?'Afstemningen er lukket':'';
      button.onclick=async()=>{if(busy)return;busy=true;votes.querySelectorAll('button').forEach(b=>b.disabled=true);try{const updated=await request(`/suggestions/${row.id}/vote`,{method:'POST',body:{direction:row.myVote===direction?0:direction},csrf:session.csrf});rows=rows.map(r=>r.id===row.id?updated:r);render();}catch(e){const warning=el('p','error-text',e.message);card.append(warning);votes.querySelectorAll('button').forEach(b=>b.disabled=false);}finally{busy=false;}};votes.append(button);
    }
    bottom.append(votes,el('span','vote-score',`${CATEGORIES[row.category]} · ${row.authorName}`));card.append(meta,el('h3','',row.title),el('p','',row.body),bottom);
    if(session?.user?.admin){const tools=el('div','staff-review'),select=el('select');select.setAttribute('aria-label',`Status for ${row.title}`);for(const [value,label]of Object.entries(STATUSES)){const option=el('option','',label);option.value=value;option.selected=value===row.status;select.append(option);}const save=el('button','secondary','Gem status');save.onclick=async()=>{save.disabled=true;try{await request(`/suggestions/${row.id}/status`,{method:'POST',body:{status:select.value},csrf:session.csrf});await load();}catch(e){save.textContent=e.message;save.disabled=false;}};tools.append(select,save);card.append(tools);}
    list.append(card);
  }
}
async function load(){const data=await request('/suggestions');rows=data.suggestions;render();}
async function boot(){
  if(!API){accountBox();render();return;}
  try{session=await request('/session');accountBox();await load();}catch{account.replaceChildren(empty('Login er ikke tilgængeligt lige nu','Prøv igen om lidt, eller find os på Discord.'));form.hidden=true;list.replaceChildren(empty('Kunne ikke hente forslag','Genindlæs siden for at prøve igen.'));list.setAttribute('aria-busy','false');}
}
form.addEventListener('submit',async event=>{event.preventDefault();if(busy)return;busy=true;const button=form.querySelector('button[type=submit]');button.disabled=true;feedback.textContent='Sender…';try{await request('/suggestions',{method:'POST',csrf:session.csrf,body:Object.fromEntries(new FormData(form))});form.reset();document.querySelector('#body-count').textContent='0 / 2000';feedback.textContent='Tak! Dit forslag er sendt til staff. Du finder det under Alle.';await load();}catch(e){feedback.textContent=e.message;}finally{busy=false;button.disabled=false;}});
document.querySelector('#idea-body').addEventListener('input',event=>document.querySelector('#body-count').textContent=`${event.target.value.length} / 2000`);
document.querySelectorAll('[data-status]').forEach(button=>button.addEventListener('click',()=>{status=button.dataset.status;document.querySelectorAll('[data-status]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});render();}));
for(const id of ['suggestion-search','suggestion-sort'])document.querySelector('#'+id).addEventListener(id.endsWith('search')?'input':'change',render);
boot();
