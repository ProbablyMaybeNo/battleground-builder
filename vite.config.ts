import {simulationBridge} from './server/simulationBridge.ts';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react(),simulationBridge()], server: { host: '127.0.0.1', port: 5173, strictPort: true }, build: { chunkSizeWarningLimit: 1200, rolldownOptions: {output: {codeSplitting: {groups: [{name: 'three',test: /node_modules[\\/]three[\\/]/,priority:20},{name: 'react',test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,priority:10}]}}} } });
