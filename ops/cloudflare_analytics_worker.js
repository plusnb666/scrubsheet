/**
 * ScrubSheet — Self-Hosted Zero-Cost Privacy Analytics Worker (Cloudflare Worker + KV)
 *
 * Free tier: 100,000 requests/day ($0/month).
 * - Never drops VPN / datacenter IPs (every real browser hit counts).
 * - Fast in Mainland China & globally.
 * - Zero cookies, zero PII, zero file contents.
 *
 * Bindings (Cloudflare Dashboard -> Settings -> Variables & Bindings):
 *   STATS_KV        (KV Namespace binding)
 * Optional Environment Variables / Secrets:
 *   ALLOWED_ORIGIN  (comma-separated origins; defaults to scrubsheet.bond)
 *   STATS_TOKEN     (if set, GET /stats requires ?token=... or Authorization: Bearer ...)
 */

const STATS_KEY = 'stats_v1';

function createEmptyStats() {
  return {
    total_views: 0,
    daily: {},
    pages: {},
    referrers: {},
    countries: {},
    events: {},
    recent: [],
    updated_at: new Date().toISOString(),
  };
}

function getCorsHeaders(request, env) {
  const allowed = (
    env.ALLOWED_ORIGIN || 'https://scrubsheet.bond,https://www.scrubsheet.bond,https://plusnb666.github.io'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = request.headers.get('Origin') || '';
  const allowOrigin =
    allowed.includes(origin) || origin.startsWith('http://localhost:') ? origin : allowed[0] || '*';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function extractReferrerHost(rawRef) {
  if (!rawRef || typeof rawRef !== 'string') return '(direct)';
  try {
    const host = new URL(rawRef).hostname.replace(/^www\./, '').toLowerCase();
    if (!host || host === 'scrubsheet.bond') return '(direct)';
    return host.slice(0, 64);
  } catch {
    return '(direct)';
  }
}

export default {
  async fetch(request, env) {
    const cors = getCorsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);

    // Health check
    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(JSON.stringify({ ok: true, service: 'scrubsheet-analytics' }), {
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    if (!env.STATS_KV) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing STATS_KV binding' }), {
        status: 500,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Read analytics summary
    if (request.method === 'GET' && url.pathname === '/stats') {
      const requiredToken = (env.STATS_TOKEN || '').trim();
      if (requiredToken) {
        const auth = request.headers.get('Authorization') || '';
        const queryToken = url.searchParams.get('token') || '';
        const bearerToken = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        if (queryToken !== requiredToken && bearerToken !== requiredToken) {
          return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
            status: 401,
            headers: { ...cors, 'Content-Type': 'application/json' },
          });
        }
      }
      const raw = await env.STATS_KV.get(STATS_KEY);
      const data = raw ? JSON.parse(raw) : createEmptyStats();
      return new Response(JSON.stringify(data), {
        headers: {
          ...cors,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      });
    }

    // Record anonymous pageview or funnel event
    if (request.method === 'POST' && url.pathname === '/hit') {
      let body = {};
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON' }), {
          status: 400,
          headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }

      const raw = await env.STATS_KV.get(STATS_KEY);
      const stats = raw ? JSON.parse(raw) : createEmptyStats();

      const now = new Date();
      const day = now.toISOString().slice(0, 10);
      const path = (typeof body.path === 'string' && body.path.trim() ? body.path.trim() : '/').slice(0, 120);
      const event = typeof body.event === 'string' ? body.event.trim().slice(0, 64) : '';
      const referrer = extractReferrerHost(body.referrer);
      const country = String(request.cf?.country || 'XX').toUpperCase().slice(0, 4);

      if (event) {
        stats.events[event] = (stats.events[event] || 0) + 1;
      } else {
        stats.total_views = (stats.total_views || 0) + 1;
        stats.daily[day] = (stats.daily[day] || 0) + 1;
        stats.pages[path] = (stats.pages[path] || 0) + 1;
        stats.referrers[referrer] = (stats.referrers[referrer] || 0) + 1;
        stats.countries[country] = (stats.countries[country] || 0) + 1;

        // Keep last 30 days only to keep KV compact
        const days = Object.keys(stats.daily).sort();
        while (days.length > 30) {
          delete stats.daily[days.shift()];
        }
      }

      stats.recent = [
        { ts: now.toISOString(), path, event: event || 'pageview', referrer, country },
        ...(Array.isArray(stats.recent) ? stats.recent : []),
      ].slice(0, 20);
      stats.updated_at = now.toISOString();

      await env.STATS_KV.put(STATS_KEY, JSON.stringify(stats));

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: false, error: 'Not found' }), {
      status: 404,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  },
};
