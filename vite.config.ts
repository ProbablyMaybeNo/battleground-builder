import { simulationBridge } from './server/simulationBridge.ts';
import { engineHash } from './server/engineIdentity.mjs';
import { buildIdentity } from './server/buildIdentity.mjs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // The account-delete middleware needs this only on the Node side. Do not
  // define or expose this value to the browser bundle.
  process.env.SUPABASE_SERVICE_ROLE_KEY ??= env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  process.env.VITE_SUPABASE_URL ??= env.VITE_SUPABASE_URL ?? '';
  process.env.VITE_SUPABASE_ANON_KEY ??= env.VITE_SUPABASE_ANON_KEY ?? '';
  process.env.SUPPORT_CONTACT ??= env.SUPPORT_CONTACT ?? '';
  process.env.STRIPE_SECRET_KEY ??= env.STRIPE_SECRET_KEY ?? '';
  process.env.STRIPE_PRICE_ID ??= env.STRIPE_PRICE_ID ?? '';
  process.env.STRIPE_WEBHOOK_SECRET ??= env.STRIPE_WEBHOOK_SECRET ?? '';
  process.env.PUBLIC_APP_URL ??= env.PUBLIC_APP_URL ?? 'http://localhost:5173';

  const engine = engineHash();
  const build = buildIdentity(engine);
  return {
    define: {
      __BATTLE_ENGINE_HASH__: JSON.stringify(engine),
      __BUILD_ID__: JSON.stringify(build.buildId),
      __SUPPORT_CONTACT__: JSON.stringify(process.env.SUPPORT_CONTACT),
    },
    plugins: [react(), simulationBridge(engine)],
    server: { host: '127.0.0.1', port: 5173, strictPort: true },
    build: {
      chunkSizeWarningLimit: 1200,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 20 },
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 10 },
            ],
          },
        },
      },
    },
  };
});
