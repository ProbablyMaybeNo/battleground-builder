import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {simulationBridge} from './server/simulationBridge.ts';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
function engineFiles(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?engineFiles(join(dir,e.name)):/\.(ts|py)$/.test(e.name)&&!e.name.includes('.test.')&&!e.name.startsWith('test_')?[join(dir,e.name)]:[]);}
const hash=createHash('sha256');for(const path of [...engineFiles('src/simulation'),...engineFiles('simulation'),...engineFiles('src/domain'),...engineFiles('server'),'package-lock.json'].sort()){hash.update(path.replaceAll('\\','/'));hash.update(readFileSync(path,'utf8').replaceAll('\r\n','\n'));}
const engineHash=hash.digest('hex');
export default defineConfig({ define:{__BATTLE_ENGINE_HASH__:JSON.stringify(engineHash)}, plugins: [react(),simulationBridge()], server: { host: '127.0.0.1', port: 5173, strictPort: true }, build: { chunkSizeWarningLimit: 1200, rolldownOptions: {output: {codeSplitting: {groups: [{name: 'three',test: /node_modules[\\/]three[\\/]/,priority:20},{name: 'react',test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,priority:10}]}}} } });
