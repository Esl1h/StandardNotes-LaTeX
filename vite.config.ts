import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Scripts may only come from the plugin's own origin: no inline code, no
// eval, no remote scripts. Styles, fonts and images stay open, because the
// host injects its theme stylesheet from wherever the app keeps themes and
// documents may link images by URL (docs/adr/0003).
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // Open for the themes the app injects and the images notes link to.
  "style-src * 'unsafe-inline' data: blob:",
  'img-src * data: blob:',
  'font-src * data:',
  "script-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// Built pages only: the dev server injects inline scripts of its own.
const contentSecurityPolicy = (): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
      injectTo: 'head-prepend',
    },
  ],
});

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [react(), contentSecurityPolicy()],
  build: {
    outDir: 'build',
    // Lists every bundled dependency with its license text, shipped in the
    // zip and on Pages next to the code it covers.
    license: { fileName: 'THIRD_PARTY_LICENSES.md' },
  },
  server: {
    // Standard Notes needs CORS when served for dev installs too.
    cors: true,
  },
  preview: {
    port: 3000,
    // The Standard Notes app downloads dev extensions over HTTP and
    // needs permissive CORS to fetch them.
    cors: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.ts',
    // e2e/ specs belong to Playwright, not to Vitest.
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**', 'src/latex/**', 'src/components/**'],
      exclude: ['src/**/*.test.*', 'src/vendor/**'],
      reporter: ['text', 'json-summary'],
      reportsDirectory: './coverage',
    },
  },
});
