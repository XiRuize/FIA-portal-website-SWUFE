import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createServer} from 'node:http';
import {openDatabase} from '../src/lib/db.js';
import {createApp} from '../src/app.js';
import {createAccountService} from '../src/lib/accounts.js';
import {buildConfig,createEnv} from '../src/lib/env.js';
import {seedPortalContent} from '../src/lib/content.js';

test('self-hosted content enforces roles, filters drafts/secrets and persists edits',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'fia-content-'));mkdirSync(path.join(dir,'materials'));
 const config=buildConfig(createEnv({envFile:path.join(dir,'none'),processEnv:{DB_PATH:path.join(dir,'content.db'),MATERIALS_DIR:path.join(dir,'materials'),RESOURCE_META_PATH:path.join(dir,'meta.json'),PORT:'0',HOST:'127.0.0.1'}}));
 const db=openDatabase(config.dbPath),accounts=createAccountService(db,config);
 for(const [username,role] of [['admin','admin'],['viewer','viewer']])assert.ok((await accounts.createAccount({username,role,password:'Test@Password2026',expiresAt:role==='viewer'?new Date(Date.now()+86400000).toISOString():null})).ok);
 const app=createApp({config,db,newsSources:[],logger:()=>{}}),server=createServer(app.handler);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const call=async(collection,action,body={},cookie)=>{
  const res=await fetch(`${origin}/api/content/${collection}/${action}`,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});return{status:res.status,body:await res.json()};
 };
 try{
  const login=async username=>{const r=await fetch(origin+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password:'Test@Password2026'})});assert.equal(r.status,200);return r.headers.getSetCookie()[0].split(';')[0];};
  const admin=await login('admin'),viewer=await login('viewer');
  const article={title:'真实服务器文章',category:'news',status:'published',content:'server content'};
  assert.equal((await call('articles','create',article)).status,401);
  assert.equal((await call('articles','create',article,viewer)).status,403);
  assert.equal((await call('articles','create',article,admin)).status,200);
  await call('articles','create',{...article,title:'draft hidden',status:'draft'},admin);
  await call('articles','create',{...article,title:'restricted',category:'production'},admin);
  assert.equal((await call('articles','list')).body.data.outputList.length,1);
  assert.equal((await call('articles','list',{},viewer)).body.data.outputList.length,2);
  const all=(await call('articles','list',{},admin)).body.data.outputList;assert.equal(all.length,3);
  assert.equal((await call('articles','update',{...article,id:all[0].id,title:'跨设备保存'},admin)).status,200);
  assert.equal((await call('articles','list')).body.data.outputList[0].title,'跨设备保存');
  assert.equal((await call('articles','create',{...article,link_url:'javascript:alert(1)'},admin)).status,400);
  assert.equal((await call('settings','create',{setting_key:'admin_token',setting_value:'hidden'},admin)).status,400);
  db.prepare('INSERT INTO settings(key,value,description,secret,updated_at) VALUES(?,?,?,?,?)').run('sensitive_custom','do not leak','',1,new Date().toISOString());
  assert.ok(!(await call('settings','list')).body.data.outputList.some(x=>x.setting_value==='do not leak'));
  assert.equal((await call('settings','create',{setting_key:'contact_email',setting_value:'member@example.invalid'},admin)).status,200);
  const rows=(await call('settings','list')).body.data.outputList,setting=rows.find(x=>x.setting_key==='contact_email');
  assert.equal((await call('settings','update',{id:setting.id,setting_key:'contact_email',setting_value:'changed@example.invalid'},admin)).status,200);
  assert.equal((await call('settings','delete',{id:setting.id},admin)).status,200);
  const seed=path.join(dir,'seed.json');writeFileSync(seed,JSON.stringify({articles:[],timeline:[],members:[],settings:{site_name:'Initial'}}));
  seedPortalContent(db,seed);db.prepare("UPDATE settings SET value='Edited' WHERE key='site_name'").run();seedPortalContent(db,seed);
  assert.equal(db.prepare("SELECT value FROM settings WHERE key='site_name'").get().value,'Edited');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM portal_content').get().n,3);
 }finally{await new Promise(resolve=>server.close(resolve));app.close();rmSync(dir,{recursive:true,force:true});}
});
