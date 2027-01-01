import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { renameSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';

// One codebase, three builds, chosen by the APP_TARGET environment variable:
//   (unset) → public site + admin together (used for local dev and the Android app)
//   site    → public site only; the admin code is left out entirely
//   admin   → admin dashboard only, served as index.html at its own URL
// base './' so the same build works on any web host AND inside the Android (Capacitor) app.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const target = (env.APP_TARGET || 'all').trim().toLowerCase();
  if (!['all', 'site', 'admin'].includes(target)) throw new Error(`APP_TARGET must be "site" or "admin", got "${target}"`);

  const input = target === 'site' ? { site: 'index.html' }
    : target === 'admin' ? { admin: 'admin.html' }
    : { site: 'index.html', admin: 'admin.html' };

  return {
    plugins: [
      react(),
      // The admin deployment serves the dashboard at "/", so rename admin.html → index.html.
      target === 'admin' && {
        name: 'admin-as-index',
        apply: 'build',
        closeBundle() {
          const out = resolve(process.cwd(), 'dist');
          renameSync(resolve(out, 'admin.html'), resolve(out, 'index.html'));
        },
      },
      // The public site also serves the Android app for download at /download/sivalayam.apk.
      // Kept out of the 'all' build on purpose: that build goes inside the APK itself.
      target === 'site' && {
        name: 'apk-download',
        apply: 'build',
        closeBundle() {
          const apk = resolve(process.cwd(), 'release/sivalayam.apk');
          if (!existsSync(apk)) return;
          mkdirSync(resolve(process.cwd(), 'dist/download'), { recursive: true });
          copyFileSync(apk, resolve(process.cwd(), 'dist/download/sivalayam.apk'));
        },
      },
    ].filter(Boolean),
    base: './',
    define: {
      // false in the site-only build, so the admin route and its bundle are dropped.
      __WITH_ADMIN__: JSON.stringify(target !== 'site'),
    },
    build: {
      outDir: 'dist',
      chunkSizeWarningLimit: 900,
      rollupOptions: { input },
    },
  };
});
