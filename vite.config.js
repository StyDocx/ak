import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import adminAuthHandler from './api/admin-auth.js';

function localAdminAuthPlugin(env) {
  return {
    name: 'local-admin-auth-api',
    configureServer(server) {
      // Expose server-only env vars to local Node middleware (never to browser bundle)
      if (env.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD) {
        process.env.ADMIN_PASSWORD = env.ADMIN_PASSWORD;
      }
      if (env.ADMIN_SESSION_SECRET && !process.env.ADMIN_SESSION_SECRET) {
        process.env.ADMIN_SESSION_SECRET = env.ADMIN_SESSION_SECRET;
      }

      server.middlewares.use('/api/admin-auth', (req, res) => {
        adminAuthHandler(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), localAdminAuthPlugin(env)],
    server: {
      port: 5173,
      open: false,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom'],
            motion: ['framer-motion'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  };
});
