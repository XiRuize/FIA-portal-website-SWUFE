/** Self-hosted content persistence; no platform workflow or browser database. */
import {existsSync,readFileSync} from 'node:fs';
import {SECRET_KEYS} from '../routes/settings.js';
const FIELDS={
 articles:['category','title','subtitle','summary','content','cover','author','source','event_date','tags','file_url','link_url','sort_index','pinned','status'],
 timeline:['year','title','description','image','sort_index','status'],
 members:['dept','role','name','avatar','grade','intro','sort_index','status'],
};
export const secretKey=key=>SECRET_KEYS.includes(String(key))||/password|passcode|token|secret|credential/i.test(String(key));
const invalid=message=>Object.assign(new Error(message),{status:400});
export function normalizeContent(kind,input){
 if(!Object.hasOwn(FIELDS,kind))throw invalid('内容类型无效');
 const out={};
 for(const key of FIELDS[kind]){
  if(key==='sort_index'||key==='pinned'){
   const value=Number(input[key]??(key==='sort_index'?100:0));
   if(!Number.isSafeInteger(value)||Math.abs(value)>1e9)throw invalid('排序值无效');out[key]=key==='pinned'?(value?1:0):value;
  }else {
   const value=input[key]??'';
   if(typeof value!=='string'||value.length>(['content','cover','avatar','image'].includes(key)?200000:10000)||value.includes('\0'))throw invalid('内容字段无效');
   out[key]=value;
  }
 }
 if(!['published','draft'].includes(out.status))throw invalid('发布状态无效');
 if(kind==='articles'&&!['banner','activity','news','finance','course','data','ebook','report','production'].includes(out.category))throw invalid('内容分类无效');
 if(kind!=='members'&&!out.title.trim())throw invalid('请填写标题');
 for(const key of ['cover','avatar','image','file_url','link_url']){
  const value=out[key];if(!value)continue;
  if(!/^(https?:\/\/|\/(?!\/)|data:image\/(png|jpeg|webp|gif);base64,)/i.test(value))throw invalid('链接或图片地址格式不正确');
 }
 return out;
}
export function createContentService(db){
 db.exec(`CREATE TABLE IF NOT EXISTS portal_content(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT NOT NULL,payload TEXT NOT NULL,created TEXT NOT NULL,modified TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS portal_content_kind ON portal_content(kind);
 CREATE TABLE IF NOT EXISTS portal_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);`);
 return {
  list(kind,identity,publicBrowsing=false){
   const admin=identity.authenticated&&identity.account.capabilities.includes('canManageContent');
   return db.prepare('SELECT * FROM portal_content WHERE kind=? ORDER BY id').all(kind).map(r=>({...JSON.parse(r.payload),id:r.id,created:r.created,modified:r.modified})).filter(r=>admin||(r.status==='published'&&(publicBrowsing||r.category!=='production'||identity.authenticated)));
  },
  write(kind,action,body){
   if(!Object.hasOwn(FIELDS,kind))throw invalid('内容类型无效');
   const now=new Date().toISOString(),id=Number(body.id);
   if(action!=='create'&&(!Number.isSafeInteger(id)||id<1))throw invalid('记录编号无效');
   if(action!=='create'&&!db.prepare('SELECT id FROM portal_content WHERE id=? AND kind=?').get(id,kind))throw Object.assign(new Error('记录不存在'),{status:404});
   if(action==='delete')return db.prepare('DELETE FROM portal_content WHERE id=? AND kind=?').run(id,kind);
   const payload=JSON.stringify(normalizeContent(kind,body));
   if(action==='create')return db.prepare('INSERT INTO portal_content(kind,payload,created,modified) VALUES(?,?,?,?)').run(kind,payload,now,now);
   if(action==='update')return db.prepare('UPDATE portal_content SET payload=?,modified=? WHERE id=? AND kind=?').run(payload,now,id,kind);
   throw invalid('操作无效');
  },
 };
}
export function seedPortalContent(db,file){
 const content=createContentService(db);
 if(db.prepare("SELECT value FROM portal_meta WHERE key='seeded'").get())return;
 if(!existsSync(file))throw Error('Content seed file missing');
 const seed=JSON.parse(readFileSync(file,'utf8'));
 db.exec('BEGIN');
 try {
  if(Number(db.prepare('SELECT COUNT(*) AS n FROM portal_content').get().n)===0){
   for(const kind of ['articles','timeline','members'])for(const row of seed[kind]??[])content.write(kind,'create',row);
  }
  for(const [key,value] of Object.entries(seed.settings??{}))if(!secretKey(key))db.prepare('INSERT OR IGNORE INTO settings(key,value,description,secret,updated_at) VALUES(?,?,?,0,?)').run(key,String(value),'',new Date().toISOString());
  db.prepare("INSERT INTO portal_meta(key,value) VALUES('seeded',?)").run(new Date().toISOString());db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');throw error;}
}
