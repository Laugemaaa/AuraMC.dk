import { createServer } from 'node:http';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { Store } from './store.mjs';
import { ticketService } from './tickets.mjs';
const random=()=>randomBytes(32).toString('hex');
const hash=value=>createHash('sha256').update(value).digest('hex');
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const cookie=(req,name)=>{const entry=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='));return entry?entry.slice(name.length+1):'';};
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
export function application({store=new Store(process.env.DB_PATH||'community.sqlite'),siteOrigin=process.env.SITE_ORIGIN||'https://auramc.dk',apiOrigin=process.env.API_ORIGIN||'https://api.auramc.dk',clientId=process.env.DISCORD_CLIENT_ID||'',clientSecret=process.env.DISCORD_CLIENT_SECRET||'',ingestToken=process.env.LEADERBOARD_INGEST_TOKEN||'',adminIds=(process.env.DISCORD_ADMIN_IDS||'').split(',').map(x=>x.trim()),botToken=process.env.DISCORD_BOT_TOKEN||'',guildId=process.env.DISCORD_GUILD_ID||'',categoryId=process.env.DISCORD_TICKET_CATEGORY_ID||'',staffRoleIds=(process.env.DISCORD_TICKET_STAFF_ROLE_IDS||'').split(',').map(x=>x.trim()).filter(Boolean),fetchDiscord=fetch}={}){
  const secure=new URL(apiOrigin).protocol==='https:',buckets=new Map();
  const tickets=ticketService({store,botToken,guildId,categoryId,staffRoleIds,fetchDiscord});
  const safeReturn=value=>{try{if(typeof value!=='string'||value.includes('\\'))return '/suggestions.html';const target=new URL(value,siteOrigin);return target.origin===siteOrigin&&/^\/(?:[A-Za-z0-9_-]+\.html)?$/.test(target.pathname)?target.pathname+target.hash:'/suggestions.html';}catch{return '/suggestions.html';}};
  if(ingestToken&&ingestToken.length<32)throw new Error('LEADERBOARD_INGEST_TOKEN skal være mindst 32 tegn.');
  for(const origin of [siteOrigin,apiOrigin])if(new URL(origin).origin!==origin||(!origin.startsWith('https://')&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)))throw new Error('Brug HTTPS og et origin uden sti.');
  const cookies=(name,value,age)=>`${name}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${secure?'; Secure':''}`;
  function limit(key,max,ms){const now=Date.now();if(buckets.size>5000)for(const[k,v]of buckets)if(v.until<now)buckets.delete(k);const bucket=buckets.get(key);if(!bucket||bucket.until<now)buckets.set(key,{n:1,until:now+ms});else if(++bucket.n>max)throw new HttpError(429,'For mange forsøg. Vent lidt, og prøv igen.');}
  function user(req){const token=cookie(req,'aura_session');if(!token)return null;const row=store.db.prepare('SELECT u.id,u.name,s.csrf FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires>?').get(hash(token),Date.now());return row?{...row,admin:adminIds.includes(row.id)}:null;}
  function requireUser(req){const me=user(req);if(!me)throw new HttpError(401,'Log ind med Discord først.');if(!equal(req.headers['x-csrf-token'],me.csrf))throw new HttpError(403,'Genindlæs siden, og prøv igen.');return me;}
  async function body(req){if(!(req.headers['content-type']||'').startsWith('application/json'))throw new HttpError(415,'Der skal sendes JSON.');let text='';let size=0;for await(const chunk of req){size+=chunk.length;if(size>131072)throw new HttpError(413,'Indholdet er for stort.');text+=chunk;}try{return JSON.parse(text);}catch{throw new HttpError(400,'Ugyldig JSON.');}}
  return async(req,res)=>{
    const origin=req.headers.origin;
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
    if(origin===siteOrigin){res.setHeader('Access-Control-Allow-Origin',siteOrigin);res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Vary','Origin');}
    const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
    const redirect=url=>{res.writeHead(302,{Location:url});res.end();};
    try{
      const url=new URL(req.url,apiOrigin),path=url.pathname;
      if(req.method==='OPTIONS'){if(origin!==siteOrigin)throw new HttpError(403,'Ikke tilladt.');res.writeHead(204,{'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,X-CSRF-Token'});res.end();return;}
      if(req.method==='POST'&&path!=='/api/leaderboards/ingest'&&origin!==siteOrigin)throw new HttpError(403,'Ikke tilladt.');
      if(path==='/health'&&req.method==='GET'){send(200,{ok:true});return;}
      if(path==='/api/leaderboards'&&req.method==='GET'){send(200,store.snapshot());return;}
      if(path==='/api/leaderboards/ingest'&&req.method==='POST'){
        if(!ingestToken||!equal(req.headers.authorization,`Bearer ${ingestToken}`))throw new HttpError(401,'Ikke tilladt.');
        limit('ingest',30,60000);const raw=await body(req);store.ingest(raw);send(200,{ok:true});return;
      }
      if(path==='/auth/discord'&&req.method==='GET'){
        if(!clientId||!clientSecret)throw new HttpError(503,'Discord-login er ikke konfigureret endnu.');
        limit(`login:${req.socket.remoteAddress}`,30,60000);const state=random();
        store.db.prepare('DELETE FROM oauth WHERE expires<?').run(Date.now());store.db.prepare('INSERT INTO oauth VALUES(?,?)').run(hash(state),Date.now()+300000);
        store.db.prepare('DELETE FROM oauth_returns WHERE state NOT IN (SELECT state FROM oauth)').run();
        store.db.prepare('INSERT INTO oauth_returns VALUES(?,?)').run(hash(state),safeReturn(url.searchParams.get('return')));
        res.setHeader('Set-Cookie',cookies('aura_oauth',state,300));
        const auth=new URL('https://discord.com/oauth2/authorize');auth.search=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:`${apiOrigin}/auth/callback`,scope:'identify',state}).toString();redirect(auth.href);return;
      }
      if(path==='/auth/callback'&&req.method==='GET'){
        const state=url.searchParams.get('state'),stored=cookie(req,'aura_oauth');
        const returnTo=safeReturn(stored?store.db.prepare('DELETE FROM oauth_returns WHERE state=? RETURNING return_to').get(hash(stored))?.return_to:null);
        const valid=stored&&equal(state,stored)&&store.db.prepare('DELETE FROM oauth WHERE state=? AND expires>? RETURNING state').get(hash(stored),Date.now());
        res.setHeader('Set-Cookie',cookies('aura_oauth','',0));
        const failUrl=new URL(returnTo,siteOrigin);failUrl.searchParams.set('login','failed');
        if(!valid||!url.searchParams.get('code')||(url.searchParams.has('iss')&&url.searchParams.get('iss')!=='https://discord.com')){redirect(failUrl.href);return;}
        try{
          const tokenResponse=await fetchDiscord('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:'authorization_code',code:url.searchParams.get('code'),redirect_uri:`${apiOrigin}/auth/callback`}),signal:AbortSignal.timeout(10000)});
          if(!tokenResponse.ok)throw Error();const token=await tokenResponse.json();
          const profileResponse=await fetchDiscord('https://discord.com/api/users/@me',{headers:{Authorization:`Bearer ${token.access_token}`},signal:AbortSignal.timeout(10000)});
          if(!profileResponse.ok)throw Error();const profile=await profileResponse.json();
          if(!/^\d{16,22}$/.test(profile.id)||typeof profile.username!=='string')throw Error();
          store.user(profile.id,(profile.global_name||profile.username).slice(0,80));const session=random(),csrf=random();
          store.db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());store.db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(hash(session),profile.id,csrf,Date.now()+604800000);
          res.setHeader('Set-Cookie',[cookies('aura_oauth','',0),cookies('aura_session',session,604800)]);redirect(`${siteOrigin}${returnTo}`);return;
        }catch{redirect(failUrl.href);return;}
      }
      if(path==='/api/session'&&req.method==='GET'){const me=user(req);send(200,{user:me?{name:me.name,admin:me.admin}:null,csrf:me?.csrf||null,loginEnabled:Boolean(clientId&&clientSecret),applicationsEnabled:tickets.enabled});return;}
      if(path==='/api/applications'&&req.method==='POST'){const me=requireUser(req);limit(`application:${me.id}`,10,60000);const result=await tickets.submit(me,await body(req));send(201,result);return;}
      if(path==='/api/logout'&&req.method==='POST'){requireUser(req);store.db.prepare('DELETE FROM sessions WHERE id=?').run(hash(cookie(req,'aura_session')));res.setHeader('Set-Cookie',cookies('aura_session','',0));send(200,{ok:true});return;}
      if(path==='/api/suggestions'&&req.method==='GET'){const me=user(req);send(200,{suggestions:store.list(me?.id,me?.admin)});return;}
      if(path==='/api/suggestions'&&req.method==='POST'){const me=requireUser(req);limit(`submit:${me.id}`,10,60000);const id=store.create(me.id,await body(req));send(201,{id:Number(id)});return;}
      const action=path.match(/^\/api\/suggestions\/(\d{1,12})\/(vote|status)$/);
      if(action&&req.method==='POST'){
        const me=requireUser(req),id=Number(action[1]);limit(`write:${me.id}`,40,60000);
        if(action[2]==='status'&&!me.admin)throw new HttpError(403,'Kun staff kan ændre status.');
        const data=await body(req);
        if(action[2]==='vote')send(200,store.vote(me.id,id,data.direction));
        else{store.status(id,data.status);send(200,{ok:true});}return;
      }
      throw new HttpError(404,'Siden findes ikke.');
    }catch(error){send(error.status||400,{error:error.status||!(error instanceof TypeError)?error.message:'Kunne ikke gennemføre handlingen.'});}
  };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const server=createServer(application());server.requestTimeout=15000;server.headersTimeout=10000;
  server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('AuraMC community API er klar.'));
}
