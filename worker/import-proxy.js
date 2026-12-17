/**
 * Cloudflare Worker — Proxy de extração Steam / itch.io para Jogos Cearenses
 * Rotas:
 *   POST /api/import-steam  { url / steam_input }
 *   POST /api/import-itch   { url / itch_url }
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

function decodeHtml(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function handleSteam(body) {
  const raw = String(body.steam_input || body.url || "").trim();
  const m = raw.match(/\/app\/(\d+)/) || raw.match(/^(\d+)$/);
  if (!m) return jsonRes({ ok: false, error: "URL ou AppID da Steam inválido." }, 400);

  const appid = m[1];
  const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=brazilian&cc=br`);
  const json = await res.json();
  const entry = json && json[appid];
  if (!entry || !entry.success || !entry.data) {
    return jsonRes({ ok: false, error: "Jogo não encontrado na Steam." }, 404);
  }
  const d = entry.data;
  const plats = [];
  if (d.platforms?.windows) plats.push("PC");
  if (d.platforms?.mac) plats.push("Mac");
  if (d.platforms?.linux) plats.push("Linux");

  const relDate = d.release_date?.date || "";
  const yearMatch = relDate.match(/(19|20)\d{2}/);
  const status = d.release_date?.coming_soon ? "Em desenvolvimento" : "Lançado";

  return jsonRes({
    ok: true,
    jogo: {
      titulo: d.name || "",
      autor_tipo: "Estúdio",
      estudio: (d.developers || []).join(", "),
      publicadora: (d.publishers || []).join(", ") || "Autopublicado",
      status,
      data_lancamento: relDate,
      ano: yearMatch ? Number(yearMatch[0]) : new Date().getFullYear(),
      plataformas: plats.length ? plats : ["PC"],
      generos: (d.genres || []).map((g) => g.description).filter(Boolean),
      capa: d.header_image || "",
      sinopse: d.short_description || "",
      links: { steam: `https://store.steampowered.com/app/${appid}/` },
    },
  });
}

async function handleItch(body) {
  const raw = String(body.itch_url || body.url || "").trim().replace(/\/+$/, "").split("?")[0];
  const m = raw.match(/^https?:\/\/([^.]+)\.itch\.io\/([^/]+)$/i);
  if (!m) {
    return jsonRes({ ok: false, error: "URL inválida do Itch.io. Use https://autor.itch.io/nome-do-jogo" }, 400);
  }

  const res = await fetch(raw, { headers: { "User-Agent": "JogosCearensesBot/1.0" } });
  if (!res.ok) return jsonRes({ ok: false, error: `Itch.io retornou HTTP ${res.status}` }, 502);
  const html = await res.text();

  const titleMatch = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i) || html.match(/<title>([^<]+)<\/title>/i);
  const rawTitle = decodeHtml(titleMatch ? titleMatch[1] : m[2]);
  const titulo = rawTitle.replace(/\s+by\s+.*$/i, "").trim();
  const authorMatch = rawTitle.match(/\s+by\s+(.+)$/i);
  const estudio = authorMatch ? authorMatch[1].trim() : m[1];

  const descMatch = html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]+)"/i);
  let sinopse = decodeHtml(descMatch ? descMatch[1] : "");
  if (sinopse.toLowerCase().startsWith("available for ")) sinopse = "";

  const imgMatch = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
  const capa = imgMatch && imgMatch[1].includes("itch.zone") ? imgMatch[1] : "";

  return jsonRes({
    ok: true,
    jogo: {
      titulo,
      autor_tipo: "Desenvolvedor",
      estudio,
      status: "Lançado",
      plataformas: ["PC", "Web"],
      generos: ["Indie"],
      capa,
      sinopse,
      links: { itch: raw },
    },
  });
}

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    if (request.method !== "POST") {
      return jsonRes({ ok: false, error: "Método não permitido." }, 405);
    }
    const body = await request.json().catch(() => ({}));
    if (url.pathname === "/api/import-steam") return handleSteam(body);
    if (url.pathname === "/api/import-itch") return handleItch(body);
    return jsonRes({ ok: false, error: "Rota não encontrada." }, 404);
  },
};
