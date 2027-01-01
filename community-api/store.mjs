import { DatabaseSync } from 'node:sqlite';
import { cleanLeaderboard, CATEGORIES, STATUSES } from '../hub-data.js';
export class Store {
  constructor(file='community.sqlite') {
    this.db=new DatabaseSync(file);this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),csrf TEXT NOT NULL,expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS oauth(state TEXT PRIMARY KEY,expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS oauth_returns(state TEXT PRIMARY KEY,return_to TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS application_tickets(user_id TEXT NOT NULL REFERENCES users(id),request_id TEXT NOT NULL,fingerprint TEXT NOT NULL,created_at INTEGER NOT NULL,channel_id TEXT,message_id TEXT,PRIMARY KEY(user_id,request_id));
      CREATE TABLE IF NOT EXISTS suggestions(id INTEGER PRIMARY KEY,author_id TEXT NOT NULL REFERENCES users(id),title TEXT NOT NULL,body TEXT NOT NULL,category TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS votes(suggestion_id INTEGER NOT NULL REFERENCES suggestions(id),user_id TEXT NOT NULL REFERENCES users(id),direction INTEGER NOT NULL CHECK(direction IN (-1,1)),PRIMARY KEY(suggestion_id,user_id));
      CREATE TABLE IF NOT EXISTS snapshots(id INTEGER PRIMARY KEY CHECK(id=1),payload TEXT NOT NULL);
    `);
  }
  user(id,name){this.db.prepare('INSERT INTO users VALUES(?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name').run(id,name);}
  list(user=null,admin=false){
    return this.db.prepare(`SELECT s.id,s.title,s.body,s.category,s.status,s.created_at AS createdAt,u.name AS authorName,
      COALESCE(SUM(v.direction=1),0) AS up,COALESCE(SUM(v.direction=-1),0) AS down,
      COALESCE(MAX(CASE WHEN v.user_id=? THEN v.direction END),0) AS myVote
      FROM suggestions s JOIN users u ON u.id=s.author_id LEFT JOIN votes v ON v.suggestion_id=s.id
      WHERE s.status!='pending' OR s.author_id=? OR ? GROUP BY s.id ORDER BY s.id DESC LIMIT 1000`).all(user||'',user||'',admin?1:0);
  }
  create(user,raw){
    if(!raw || typeof raw.title!=='string'||typeof raw.body!=='string'||!Object.hasOwn(CATEGORIES,raw.category)||raw.title.trim().length<5||raw.title.trim().length>90||raw.body.trim().length<20||raw.body.trim().length>2000)throw new Error('Skriv en overskrift på 5–90 tegn og en beskrivelse på 20–2000 tegn.');
    const latest=this.db.prepare('SELECT created_at FROM suggestions WHERE author_id=? ORDER BY id DESC LIMIT 1').get(user);
    if(latest&&Date.now()-Date.parse(latest.created_at)<300000)throw new Error('Vent fem minutter, før du sender et nyt forslag.');
    const daily=this.db.prepare('SELECT COUNT(*) AS n FROM suggestions WHERE author_id=? AND created_at>?').get(user,new Date(Date.now()-86400000).toISOString());
    if(daily.n>=10)throw new Error('Du kan sende højst ti forslag om dagen.');
    return this.db.prepare('INSERT INTO suggestions(author_id,title,body,category,created_at) VALUES(?,?,?,?,?)').run(user,raw.title.trim(),raw.body.trim(),raw.category,new Date().toISOString()).lastInsertRowid;
  }
  vote(user,id,direction){
    if(![-1,0,1].includes(direction))throw new Error('Ugyldig stemme.');
    const row=this.db.prepare('SELECT status FROM suggestions WHERE id=?').get(id);
    if(!row||row.status!=='voting')throw new Error('Forslaget er ikke til afstemning.');
    if(direction===0)this.db.prepare('DELETE FROM votes WHERE suggestion_id=? AND user_id=?').run(id,user);
    else this.db.prepare('INSERT INTO votes VALUES(?,?,?) ON CONFLICT(suggestion_id,user_id) DO UPDATE SET direction=excluded.direction').run(id,user,direction);
    return this.list(user).find(row=>row.id===id);
  }
  status(id,value){
    if(!Object.hasOwn(STATUSES,value))throw new Error('Ugyldig status.');
    if(!this.db.prepare('UPDATE suggestions SET status=? WHERE id=?').run(value,id).changes)throw new Error('Forslaget findes ikke.');
  }
  snapshot(){const row=this.db.prepare('SELECT payload FROM snapshots WHERE id=1').get();return row?JSON.parse(row.payload):{updatedAt:null,boards:{guardKills:[],prisonerKills:[],officerKills:[],inspectorKills:[]}};}
  ingest(raw){const clean=cleanLeaderboard(raw),previous=this.snapshot();if(previous.updatedAt&&Date.parse(clean.updatedAt)<=Date.parse(previous.updatedAt))throw new Error('Opdateringen er ældre end de gemte tal.');this.db.prepare('INSERT INTO snapshots VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload').run(JSON.stringify(clean));return clean;}
  close(){this.db.close();}
}
