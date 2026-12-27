import { defineConfig } from '@playwright/test';

// A port of its own: other repos serve their dev builds on 3000, and
// reuseExistingServer must never test against the wrong app.
const PORT = 3179;

export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: `http://localhost:${PORT}`,
  },
  // Builds once and serves like the Standard Notes dev install does;
  // reuse an already running preview server when possible.
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/index.html`,
    reuseExistingServer: true,
    timeout: 120000,
  },
});
