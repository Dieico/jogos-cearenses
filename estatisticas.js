(() => {
  const LOJA_LABELS = { steam: "Steam", itch: "Itch.io", google_play: "Google Play", site: "Site", instagram: "Instagram" };

  const normKey = (v) =>
    String(v || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const splitList = (v) =>
    (Array.isArray(v) ? v : [v])
      .flatMap((item) => String(item || "").split(/[,;]/))
      .map((s) => s.trim())
      .filter(Boolean);

  function count(jogos, getter) {
    const map = new Map();
    for (const j of jogos) {
      const vals = getter(j);
      const seenInGame = new Set();
      for (const raw of vals) {
        const label = String(raw || "").trim();
        const key = normKey(label);
        if (!key || seenInGame.has(key)) continue;
        seenInGame.add(key);
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, { label, count: 1 });
        }
      }
    }
    return [...map.values()]
      .map((entry) => [entry.label, entry.count])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));
  }

  async function fetchJsonWithRetry(url, retries = 3) {
    const delays = [400, 900, 1500];
    let lastErr;
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const sep = url.includes("?") ? "&" : "?";
        const response = await fetch(`${url}${sep}v=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
      } catch (err) {
        lastErr = err;
        if (attempt < retries - 1) {
          await new Promise((resolve) => setTimeout(resolve, delays[attempt] || 1000));
        }
      }
    }
    throw lastErr;
  }

  function link(param, value) {
    return `./index.html?${param}=${encodeURIComponent(value)}`;
  }

  function renderBars(el, entries, param, limit) {
    el.innerHTML = "";
    const list = limit ? entries.slice(0, limit) : entries;
    if (!list.length) {
      const p = document.createElement("p");
      p.className = "st-empty";
      p.textContent = "Ainda sem dados preenchidos.";
      el.appendChild(p);
      return;
    }
    const max = Math.max(...list.map((e) => e[1]));
    for (const [label, val] of list) {
      const row = document.createElement("div");
      row.className = "st-row";

      const lbl = document.createElement(param ? "a" : "span");
      lbl.className = "st-label";
      lbl.textContent = label;
      lbl.title = label;
      if (param) lbl.href = link(param, label);

      const track = document.createElement("div");
      track.className = "st-track";
      const fill = document.createElement("div");
      fill.className = "st-fill";
      track.appendChild(fill);

      const v = document.createElement("span");
      v.className = "st-val";
      v.textContent = val;

      row.append(lbl, track, v);
      el.appendChild(row);
      requestAnimationFrame(() => (fill.style.width = `${(val / max) * 100}%`));
    }
  }

  function renderCols(el, entries) {
    el.innerHTML = "";
    const max = Math.max(1, ...entries.map((e) => e[1]));
    for (const [label, val] of entries) {
      const col = document.createElement("a");
      col.className = "st-col";
      col.href = `./timeline.html`;
      col.title = `${label}: ${val} jogo(s)`;
      const v = document.createElement("span");
      v.className = "st-colval";
      v.textContent = val;
      const bar = document.createElement("div");
      bar.className = "st-colbar";
      const l = document.createElement("span");
      l.className = "st-collabel";
      l.textContent = label;
      col.append(v, bar, l);
      el.appendChild(col);
      requestAnimationFrame(() => (bar.style.height = `${(val / max) * 150}px`));
    }
  }

  function kpi(container, value, label) {
    const d = document.createElement("div");
    d.className = "st-kpi";
    const s = document.createElement("strong");
    s.textContent = value;
    const sp = document.createElement("span");
    sp.textContent = label;
    d.append(s, sp);
    container.appendChild(d);
  }

  fetchJsonWithRetry("./data/jogos.json", 3)
    .then((data) => {
      const jogos = data.jogos || [];

      if (data.atualizado_em) {
        const [y, m, d] = String(data.atualizado_em).split("-");
        document.getElementById("st-updated").textContent = `Última atualização: ${d}/${m}/${y}`;
      }

      const devs = count(jogos, (j) => splitList(j.estudio));
      const cidades = count(jogos, (j) => [j.cidade || "Não informada"]);
      const anos = count(jogos, (j) => (j.ano ? [String(j.ano)] : [])).sort((a, b) => Number(a[0]) - Number(b[0]));
      const comLoja = jogos.filter((j) => Object.values(j.links || {}).some(Boolean)).length;

      const kpis = document.getElementById("st-kpis");
      kpi(kpis, jogos.length, "jogos no acervo");
      kpi(kpis, devs.length, "desenvolvedores");
      kpi(kpis, cidades.length, "cidades");
      kpi(kpis, anos.length ? `${anos[0][0]}–${anos[anos.length - 1][0]}` : "—", "período coberto");
      kpi(kpis, comLoja, "com link público");

      renderCols(document.getElementById("ch-anos"), anos);
      renderBars(document.getElementById("ch-contexto"), count(jogos, (j) => [j.contexto || "Não informado"]), "contexto", 10);
      renderBars(
        document.getElementById("ch-lojas"),
        count(jogos, (j) => {
          const ks = Object.entries(j.links || {}).filter(([, v]) => v).map(([k]) => LOJA_LABELS[k] || k);
          return ks.length ? ks : ["Sem link"];
        }),
        null
      );
      renderBars(document.getElementById("ch-plataformas"), count(jogos, (j) => splitList(j.plataformas)), "plataforma");
      renderBars(document.getElementById("ch-cidades"), cidades, "cidade");
      renderBars(document.getElementById("ch-status"), count(jogos, (j) => [j.status || "Não informado"]), "status");
      renderBars(document.getElementById("ch-devs"), devs, "estudio", 10);
      renderBars(document.getElementById("ch-generos"), count(jogos, (j) => splitList(j.generos)), null, 10);
      renderBars(document.getElementById("ch-engine"), count(jogos, (j) => (j.engine ? [j.engine] : [])), null);
      renderBars(document.getElementById("ch-ia"), count(jogos, (j) => (j.uso_ia ? [j.uso_ia] : [])), null);
    })
    .catch(() => {
      document.getElementById("st-updated").textContent = "Não foi possível carregar os dados.";
    });
})();
