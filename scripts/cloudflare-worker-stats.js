/**
 * Cloudflare Worker para contagem global do "Top 5 mais acessados" de jogoscearenses.com.br.
 *
 * Como ativar (plano grátis — 100.000 req/dia):
 * 1. No Cloudflare, vá em Storage & Databases -> KV -> Create a namespace -> nome: JOGOS_STATS
 * 2. Vá em Compute -> Workers & Pages -> Create -> Create Worker -> nome: jogos-cearenses-stats
 * 3. Cole este código no editor e clique em Deploy.
 * 4. Em Settings -> Bindings do Worker, adicione um KV Namespace binding:
 *    Variable name: JOGOS_STATS  |  KV namespace: JOGOS_STATS
 * 5. Copie a URL do Worker (ex: https://jogos-cearenses-stats.SEU-USER.workers.dev)
 *    e cole em `const STATS_API_URL = "..."` na linha 3 de app.js!
 */

const ALLOWED_ORIGINS = new Set([
  "https://jogoscearenses.com.br",
  "https://www.jogoscearenses.com.br",
  "http://127.0.0.1:8000",
  "http://localhost:8000",
]);

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://jogoscearenses.com.br";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
  };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const headers = corsHeaders(request);

    if (request.method === "GET" && url.pathname === "/top") {
      const raw = (await env.JOGOS_STATS.get("hits_map", "json")) || {};
      const top = Object.entries(raw)
        .map(([id, count]) => ({ id, count: Number(count) || 0 }))
        .filter((item) => item.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      return new Response(JSON.stringify({ top }), { headers });
    }

    if (request.method === "POST" && url.pathname === "/hit") {
      let body;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400, headers });
      }
      const id = String(body?.id || "").trim().slice(0, 100);
      if (!id || !/^[a-z0-9-]+$/i.test(id)) {
        return new Response(JSON.stringify({ error: "Invalid id" }), { status: 400, headers });
      }
      const raw = (await env.JOGOS_STATS.get("hits_map", "json")) || {};
      raw[id] = (Number(raw[id]) || 0) + 1;
      await env.JOGOS_STATS.put("hits_map", JSON.stringify(raw));
      return new Response(JSON.stringify({ ok: true, id, count: raw[id] }), { headers });
    }

    return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
  },
};
