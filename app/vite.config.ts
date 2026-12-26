import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function injectStaticAnalytics() {
  return {
    name: 'inject-static-analytics',
    closeBundle() {
      const code = (process.env.VITE_GOATCOUNTER_CODE || '').trim();
      if (!code) return;
      const snippet = `<script data-goatcounter="https://${code}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n</body>`;
      const targets: string[] = [];
      const indexHtml = resolve(__dirname, 'dist/index.html');
      if (existsSync(indexHtml)) targets.push(indexHtml);
      const guidesDir = resolve(__dirname, 'dist/guides');
      if (existsSync(guidesDir)) {
        for (const file of readdirSync(guidesDir)) {
          if (file.endsWith('.html')) targets.push(resolve(guidesDir, file));
        }
      }
      for (const fullPath of targets) {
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
  plugins: [react(), tailwindcss(), injectStaticAnalytics()],
  test: {
    environment: 'node',
    globals: true,
  },
} as import('vite').UserConfig & { test: { environment: string; globals: boolean } });
