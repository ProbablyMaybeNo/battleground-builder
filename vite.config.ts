import {simulationBridge} from './server/simulationBridge.ts';
import {engineHash} from './server/engineIdentity.mjs';
import {buildIdentity} from './server/buildIdentity.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const engine=engineHash();
const build=buildIdentity(engine);
export default defineConfig({ define:{__BATTLE_ENGINE_HASH__:JSON.stringify(engine),__BUILD_ID__:JSON.stringify(build.buildId),__SUPPORT_CONTACT__:JSON.stringify(process.env.SUPPORT_CONTACT??'')}, plugins: [react(),simulationBridge()], server: { host: '127.0.0.1', port: 5173, strictPort: true }, build: { chunkSizeWarningLimit: 1200, rolldownOptions: {output: {codeSplitting: {groups: [{name: 'three',test: /node_modules[\\/]three[\\/]/,priority:20},{name: 'react',test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,priority:10}]}}} } });
