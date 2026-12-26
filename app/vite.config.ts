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
      const selfUrl = (process.env.VITE_SELF_ANALYTICS_URL || '').trim().replace(/\/+$/, '');

      const statsHtml = resolve(__dirname, 'dist/stats.html');
      if (selfUrl && existsSync(statsHtml)) {
        const html = readFileSync(statsHtml, 'utf-8');
        writeFileSync(statsHtml, html.replaceAll('__SELF_ANALYTICS_URL__', selfUrl), 'utf-8');
      }

      const targets: string[] = [];
      const indexHtml = resolve(__dirname, 'dist/index.html');
      if (existsSync(indexHtml)) targets.push(indexHtml);
      const guidesDir = resolve(__dirname, 'dist/guides');
      const guidePaths = new Set<string>();
      if (existsSync(guidesDir)) {
        for (const file of readdirSync(guidesDir)) {
          if (file.endsWith('.html')) {
            const p = resolve(guidesDir, file);
            targets.push(p);
            guidePaths.add(p);
          }
        }
      }

      for (const fullPath of targets) {
        let html = readFileSync(fullPath, 'utf-8');
        if (code && !html.includes('data-goatcounter') && html.includes('</body>')) {
          const snippet = `<script data-goatcounter="https://${code}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n</body>`;
          html = html.replace('</body>', snippet);
        }
        if (selfUrl && guidePaths.has(fullPath) && !html.includes('data-self-stats') && html.includes('</body>')) {
          const beacon = `<script data-self-stats="1">fetch("${selfUrl}/hit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({path:location.pathname,referrer:document.referrer}),keepalive:true}).catch(function(){});</script>\n</body>`;
          html = html.replace('</body>', beacon);
        }
        writeFileSync(fullPath, html, 'utf-8');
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
