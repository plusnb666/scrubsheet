import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function injectGuidesAnalytics() {
  return {
    name: 'inject-guides-analytics',
    closeBundle() {
      const code = (process.env.VITE_GOATCOUNTER_CODE || '').trim();
      const guidesDir = resolve(__dirname, 'dist/guides');
      if (!code || !existsSync(guidesDir)) return;
      const snippet = `<script async data-goatcounter="https://${code}.goatcounter.com/count" src="https://gc.zgo.at/count.js"></script>\n</body>`;
      for (const file of readdirSync(guidesDir)) {
        if (!file.endsWith('.html')) continue;
        const fullPath = resolve(guidesDir, file);
        const html = readFileSync(fullPath, 'utf-8');
        if (!html.includes('data-goatcounter') && html.includes('</body>')) {
          writeFileSync(fullPath, html.replace('</body>', snippet), 'utf-8');
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), injectGuidesAnalytics()],
  test: {
    environment: 'node',
    globals: true,
  },
} as import('vite').UserConfig & { test: { environment: string; globals: boolean } });
