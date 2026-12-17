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

async function handleAppStore(body) {
  const raw = String(body.url || "").trim();
  const m = raw.match(/id(\d+)/i);
  if (!m) return jsonRes({ ok: false, error: "URL da App Store inválida (precisa conter id123456)." }, 400);
  const res = await fetch(`https://itunes.apple.com/lookup?id=${m[1]}&country=br`);
  const json = await res.json();
  const d = json && json.results && json.results[0];
  if (!d) return jsonRes({ ok: false, error: "Jogo não encontrado na App Store." }, 404);
  const rel = d.releaseDate ? d.releaseDate.slice(0, 10) : "";
  const year = rel ? Number(rel.slice(0, 4)) : new Date().getFullYear();
  return jsonRes({
    ok: true,
    jogo: {
      titulo: d.trackName || "",
      autor_tipo: "Estúdio",
      estudio: d.artistName || d.sellerName || "",
      status: "Lançado",
      data_lancamento: rel ? `${rel.slice(8, 10)}/${rel.slice(5, 7)}/${rel.slice(0, 4)}` : "",
      ano: year,
      plataformas: ["iOS"],
      generos: (d.genres || []).filter((g) => g !== "Games"),
      distribuicao: d.price && d.price > 0 ? "Pago" : "Gratuito",
      capa: d.artworkUrl512 || d.artworkUrl100 || "",
      sinopse: d.description || "",
      links: { site: raw },
    },
  });
}

async function handleGooglePlay(body) {
  const raw = String(body.url || "").trim();
  const m = raw.match(/[?&]id=([a-zA-Z0-9._]+)/);
  if (!m) return jsonRes({ ok: false, error: "URL da Google Play inválida (precisa conter ?id=pacote)." }, 400);
  const cleanUrl = `https://play.google.com/store/apps/details?id=${m[1]}&hl=pt_BR&gl=BR`;
  const res = await fetch(cleanUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) return jsonRes({ ok: false, error: `Google Play retornou HTTP ${res.status}` }, 502);
  const html = await res.text();
  const titleM = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i);
  const descM = html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]+)"/i);
  const imgM = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
  const titulo = decodeHtml(titleM ? titleM[1].replace(/\s*[-–]\s*Apps.*$/i, "") : m[1]);
  return jsonRes({
    ok: true,
    jogo: {
      titulo,
      autor_tipo: "Estúdio",
      estudio: "",
      status: "Lançado",
      plataformas: ["Android"],
      generos: ["Indie"],
      capa: imgM ? imgM[1] : "",
      sinopse: decodeHtml(descM ? descM[1] : ""),
      links: { google_play: cleanUrl },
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
    if (url.pathname === "/api/import-appstore") return handleAppStore(body);
    if (url.pathname === "/api/import-gplay") return handleGooglePlay(body);
    return jsonRes({ ok: false, error: "Rota não encontrada." }, 404);
  },
};
