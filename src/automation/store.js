import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../config.js';
fs.mkdirSync(config.dataDir,{recursive:true});
export const filename=path.join(config.dataDir,'automation.sqlite');
const sql=new DatabaseSync(filename);
sql.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS records(kind TEXT NOT NULL,id TEXT NOT NULL,owner TEXT NOT NULL,updated INTEGER NOT NULL,data TEXT NOT NULL,PRIMARY KEY(kind,id)); CREATE INDEX IF NOT EXISTS records_owner ON records(kind,owner);');
fs.chmodSync(filename,0o600);
const read=sql.prepare('SELECT data FROM records WHERE kind=? AND id=?');
const write=sql.prepare('INSERT INTO records VALUES(?,?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET owner=excluded.owner,updated=excluded.updated,data=excluded.data');
export const id=p=>p+'_'+crypto.randomBytes(12).toString('base64url');
export const get=(kind,id)=>{const row=read.get(kind,String(id));return row?JSON.parse(row.data):null;};
export function put(kind,value){write.run(kind,value.id,value.owner||'',Date.now(),JSON.stringify(value));return value;}
export const list=(kind,owner)=>sql.prepare(owner===undefined?'SELECT data FROM records WHERE kind=? ORDER BY updated,id':'SELECT data FROM records WHERE kind=? AND owner=? ORDER BY updated,id').all(...(owner===undefined?[kind]:[kind,owner])).map(r=>JSON.parse(r.data));
export const remove=(kind,id)=>sql.prepare('DELETE FROM records WHERE kind=? AND id=?').run(kind,id);
export function transaction(fn){sql.exec('BEGIN IMMEDIATE');try{const value=fn();if(value?.then)throw Error('Transactions must be synchronous');sql.exec('COMMIT');return value;}catch(e){sql.exec('ROLLBACK');throw e;}}
export function snapshot(destination){if(fs.existsSync(destination))throw Error('Backup already exists');sql.exec('PRAGMA wal_checkpoint(FULL)');sql.prepare('VACUUM INTO ?').run(destination);fs.chmodSync(destination,0o600);}
export function integrity(){return sql.prepare('PRAGMA integrity_check').get().integrity_check;}
// Consistent database-only daily snapshot. Full restoration also needs the JSON stores, keys and media.
export function dailyBackup(now=new Date()){
 const dir=path.join(config.dataDir,'automation-backups');fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const name='automation-'+now.toISOString().slice(0,10)+'.sqlite',destination=path.join(dir,name);
 if(!fs.existsSync(destination))snapshot(destination);
 const files=fs.readdirSync(dir).filter(f=>/^automation-\d{4}-\d{2}-\d{2}\.sqlite$/.test(f)).sort();
 for(const old of files.slice(0,-7))fs.rmSync(path.join(dir,old));return destination;
}
