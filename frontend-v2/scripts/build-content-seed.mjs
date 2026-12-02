import ts from 'typescript';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const code=await readFile(new URL('../src/data/seed.ts',import.meta.url),'utf8');
const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText;
const seed=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const rename=row=>Object.fromEntries(Object.entries(row).filter(([k])=>!['id','createdAt','updatedAt'].includes(k)).map(([k,v])=>[{eventDate:'event_date',fileUrl:'file_url',linkUrl:'link_url',sortIndex:'sort_index'}[k]??k,v]));
await mkdir(new URL('../server/data/',import.meta.url),{recursive:true});
await writeFile(new URL('../server/data/content-seed.json',import.meta.url),JSON.stringify({articles:seed.SEED_ARTICLES.map(rename),timeline:seed.SEED_TIMELINE.map(rename),members:seed.SEED_MEMBERS.map(rename),settings:seed.SEED_SETTINGS}));
