import {fileURLToPath} from 'node:url';
import {createEnv,buildConfig} from '../src/lib/env.js';
import {openDatabase} from '../src/lib/db.js';
import {seedPortalContent} from '../src/lib/content.js';
const db=openDatabase(buildConfig(createEnv()).dbPath);
try{seedPortalContent(db,fileURLToPath(new URL('../data/content-seed.json',import.meta.url)));console.log('Server content initialized; existing content retained.');}finally{db.close();}
