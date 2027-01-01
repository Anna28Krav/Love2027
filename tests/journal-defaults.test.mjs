import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {ensureJournalDefaults} from '../worker/journal-defaults.js';
test('starter setup preserves existing content, leaves other private notes alone, and runs only once',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(await readFile(new URL('../drizzle/0000_new_chapter.sql',import.meta.url),'utf8'));
 function prepare(sql){let params=[];return{bind(...p){params=p;return this},async first(){return db.prepare(sql).get(...params)||null},async all(){return{results:db.prepare(sql).all(...params)}},async run(){return{meta:{changes:db.prepare(sql).run(...params).changes}}}}}
 const env={DB:{prepare,async batch(ss){db.exec('BEGIN');try{for(const s of ss)await s.run();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}}};
 const content={title:'Что для меня важно',template:'answers',fields:{'Что мне сейчас важно?':'Наши отношения'},text:'Старый текст',files:['file1'],layers:[{fileId:'file1',w:82}],draft:true};
 db.prepare('INSERT INTO entries(id,kind,author,visibility,data,updated_at) VALUES(?,?,?,?,?,?)').run('old','note','anya','private',JSON.stringify(content),'2026-12-01');
 db.prepare('INSERT INTO entries(id,kind,author,visibility,data,updated_at) VALUES(?,?,?,?,?,?)').run('personal','note','anya','private',JSON.stringify({text:'Личное'}),'2026-12-01');
 await ensureJournalDefaults(env);
 const row=db.prepare('SELECT * FROM entries WHERE id=?').get('old'),saved=JSON.parse(row.data);
 assert.equal(row.visibility,'shared');assert.equal(saved.draft,false);assert.equal(saved.text,content.text);assert.deepEqual(saved.fields,content.fields);assert.deepEqual(saved.layers,content.layers);assert.deepEqual(saved.files,content.files);
 assert.equal(db.prepare('SELECT visibility FROM entries WHERE id=?').get('personal').visibility,'private');
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM entries WHERE kind='note'").get().n,7);
 db.prepare('UPDATE entries SET visibility=? WHERE id=?').run('private','old');await ensureJournalDefaults(env);
 assert.equal(db.prepare('SELECT visibility FROM entries WHERE id=?').get('old').visibility,'private');db.close();
});
