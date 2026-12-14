import {createContentService,secretKey} from '../lib/content.js';
export function createContentRoutes(ctx){
 const {db,http}=ctx,content=createContentService(db);
 return {async handle(req,res,{collection,action}){
  if(!['articles','timeline','members','settings'].includes(collection)||!['list','create','update','delete'].includes(action))return http.sendError(res,404,'NOT_FOUND','内容接口不存在',ctx.cors);
  if(action!=='list'&&!ctx.guards.admin(req,res))return;
  const body=await http.readJsonBody(req);
  const reply=rows=>{res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...ctx.cors});res.end(JSON.stringify({success:true,message:'',data:{outputList:rows}}));};
  try {
   if(collection!=='settings'){
    if(action==='list')return reply(content.list(collection,ctx.identityOf(req),ctx.config.publicBrowsing));
    content.write(collection,action,body);return reply([]);
   }
   const rows=db.prepare('SELECT rowid AS id,key,value,description,secret FROM settings ORDER BY key').all();
   const publicRow=r=>!Number(r.secret)&&!secretKey(r.key);
   if(action==='list')return reply(rows.filter(publicRow).map(r=>({id:r.id,setting_key:r.key,setting_value:r.value,description:r.description})));
   const id=Number(body.id),existing=rows.find(r=>Number(r.id)===id);
   if(action!=='create'&&(!existing||!publicRow(existing)))return http.sendError(res,400,'INVALID_BODY','配置项不存在或不可修改',ctx.cors);
   if(action==='delete'){db.prepare('DELETE FROM settings WHERE rowid=?').run(id);return reply([]);}
   const key=body.setting_key,value=body.setting_value??'',description=body.description??'';
   if(typeof key!=='string'||!/^[a-zA-Z][a-zA-Z0-9_]{0,99}$/.test(key)||secretKey(key)||typeof value!=='string'||value.length>200000||typeof description!=='string'||description.length>10000)return http.sendError(res,400,'INVALID_BODY','配置字段无效或属于敏感项',ctx.cors);
   const now=new Date().toISOString();
   if(action==='create')db.prepare('INSERT INTO settings(key,value,description,secret,updated_at) VALUES(?,?,?,0,?)').run(key,value,description,now);
   else db.prepare('UPDATE settings SET key=?,value=?,description=?,updated_at=? WHERE rowid=? AND secret=0').run(key,value,description,now,id);
   return reply([]);
  }catch(error){
   if(error.status)return http.sendError(res,error.status,'INVALID_CONTENT',error.message,ctx.cors);
   if(error.code?.includes('SQLITE_CONSTRAINT'))return http.sendError(res,409,'CONFLICT','配置项已存在',ctx.cors);
   throw error;
  }
 }};
}
