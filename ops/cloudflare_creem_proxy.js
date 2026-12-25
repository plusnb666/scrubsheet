/**
 * ScrubSheet — Creem.io Secure License Activation Proxy (Cloudflare Worker)
 *
 * Free tier: 100,000 requests/day ($0/month).
 * Keeps CREEM_API_KEY strictly on the server edge — never exposed in browser JS.
 *
 * Required Cloudflare Worker Secret:
 *   CREEM_API_KEY   (creem_test_... for test mode, creem_... for live mode)
 * Optional Environment Variable:
 *   ALLOWED_ORIGIN  (defaults to "https://plusnb666.github.io")
 */

export default {
  async fetch(request, env) {
    const allowedOrigins = (
      env.ALLOWED_ORIGIN || 'https://scrubsheet.bond,https://www.scrubsheet.bond,https://plusnb666.github.io'
    )
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const requestOrigin = request.headers.get('Origin') || '';
    const corsOrigin =
      allowedOrigins.includes(requestOrigin) || requestOrigin.startsWith('http://localhost:')
        ? requestOrigin
        : allowedOrigins[0] || 'https://scrubsheet.bond';

    const corsHeaders = {
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/activate') {
      return new Response(JSON.stringify({ valid: false, error: 'Not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = (env.CREEM_API_KEY || '').trim();
    if (!apiKey) {
      return new Response(
        JSON.stringify({ valid: false, error: 'CREEM_API_KEY secret is not configured.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ valid: false, error: 'Invalid JSON body.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    const instanceName =
      typeof body?.instance_name === 'string' && body.instance_name.trim()
        ? body.instance_name.trim()
        : 'scrubsheet-web';

    if (!key) {
      return new Response(JSON.stringify({ valid: false, error: 'License key is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const baseUrl = apiKey.startsWith('creem_test_')
      ? 'https://test-api.creem.io/v1'
      : 'https://api.creem.io/v1';

    try {
      const upstream = await fetch(`${baseUrl}/licenses/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          key,
          instance_name: instanceName,
        }),
      });

      const data = await upstream.json();
      const status = typeof data?.status === 'string' ? data.status : undefined;
      const valid = upstream.ok && (status === 'active' || data?.valid === true);

      return new Response(
        JSON.stringify({
          valid,
          status,
          instance_id: data?.instance?.id || data?.instance_id,
          error: valid ? undefined : data?.message || data?.error || 'License key is invalid or inactive.',
        }),
        {
          status: valid ? 200 : 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } catch {
      return new Response(
        JSON.stringify({ valid: false, error: 'Unable to reach Creem license server.' }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  },
};
