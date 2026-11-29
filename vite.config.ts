import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify - file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              // Runtime data files written by the server must not trigger page reloads
              ignored: [
                '**/workspace-backup.json',
                '**/news-cache.json',
                '**/release/**',
                '**/release-*/**',
                '**/server/**',
                '**/electron/**',
                '**/server.ts',
              ],
            },
      allowedHosts: true as const,
    },
  };
});
