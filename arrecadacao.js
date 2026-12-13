(() => {
  const DATA_URL = "./data/arrecadacao.json";
  const CATALOG_URL = "./data/jogos.json";
  const STORE_LABELS = {
    steam: "Steam",
    itch: "Itch.io",
    google_play: "Google Play",
    site: "Site",
    instagram: "Instagram",
  };

  const jogosById = new Map();

  const detailEls = {
    modal: document.getElementById("detail-modal"),
    cover: document.getElementById("detail-cover"),
    status: document.getElementById("detail-status"),
    metaInline: document.getElementById("detail-meta-inline"),
    title: document.getElementById("detail-title"),
    studio: document.getElementById("detail-studio"),
    synopsis: document.getElementById("detail-synopsis"),
    genres: document.getElementById("detail-genres"),
    platforms: document.getElementById("detail-platforms"),
    contextWrap: document.getElementById("detail-context-wrap"),
    context: document.getElementById("detail-context"),
    publisherWrap: document.getElementById("detail-publisher-wrap"),
    publisher: document.getElementById("detail-publisher"),
    engineWrap: document.getElementById("detail-engine-wrap"),
    engine: document.getElementById("detail-engine"),
    distWrap: document.getElementById("detail-dist-wrap"),
    dist: document.getElementById("detail-dist"),
    themeWrap: document.getElementById("detail-theme-wrap"),
    theme: document.getElementById("detail-theme"),
    langsWrap: document.getElementById("detail-langs-wrap"),
    langs: document.getElementById("detail-langs"),
    iaWrap: document.getElementById("detail-ia-wrap"),
    ia: document.getElementById("detail-ia"),
    linksWrap: document.getElementById("detail-links-wrap"),
    links: document.getElementById("detail-links"),
  };

  function sanitizeColor(hex) {
    return /^#[0-9a-fA-F]{6}$/.test(hex || "") ? hex : "#0e5a7a";
  }

  function buildDetailCover(jogo) {
    const wrapper = document.createElement("div");
    wrapper.style.width = "100%";
    wrapper.style.height = "100%";

    const renderFallback = () => {
      wrapper.innerHTML = "";
      const fallback = document.createElement("div");
      fallback.className = "detail-cover-fallback";
      fallback.style.backgroundColor = sanitizeColor(jogo.cor_destaque);
      const t = document.createElement("span");
      t.className = "detail-cover-fallback-title";
      t.textContent = jogo.titulo || "Sem título";
      const s = document.createElement("span");
      s.className = "detail-cover-fallback-studio";
      s.textContent = jogo.estudio || "";
      fallback.append(t, s);
      wrapper.appendChild(fallback);
    };

    if (jogo.capa && String(jogo.capa).trim()) {
      const img = document.createElement("img");
      img.src = jogo.capa.trim();
      img.alt = `Capa de ${jogo.titulo || "jogo"}`;
      img.loading = "lazy";
      img.addEventListener("error", renderFallback);
      wrapper.appendChild(img);
    } else {
      renderFallback();
    }
    return wrapper;
  }

  function openDetailModal(jogo) {
    if (!detailEls.modal || !jogo) return;
    detailEls.cover.innerHTML = "";
    detailEls.cover.appendChild(buildDetailCover(jogo));
    detailEls.status.textContent = jogo.status || "Sem status";
    const pub = jogo.data_lancamento ? String(jogo.data_lancamento).trim() : jogo.ano ? String(jogo.ano) : "";
    detailEls.metaInline.textContent = [jogo.cidade, pub].filter(Boolean).join(" · ");
    detailEls.title.textContent = jogo.titulo || "Sem título";
    detailEls.studio.textContent = jogo.estudio || "Estúdio não informado";
    detailEls.synopsis.textContent = jogo.sinopse || "Sem sinopse cadastrada.";

    const fmtList = (v) =>
      Array.isArray(v) ? v.filter(Boolean).join(", ") : String(v || "").trim();

    detailEls.genres.textContent = fmtList(jogo.generos) || "—";
    detailEls.platforms.textContent = fmtList(jogo.plataformas) || "—";

    const setOpt = (wrap, el, val) => {
      if (!wrap || !el) return;
      const formatted = fmtList(val);
      if (formatted) {
        el.textContent = formatted;
        wrap.hidden = false;
      } else {
        el.textContent = "";
        wrap.hidden = true;
      }
    };

    setOpt(detailEls.contextWrap, detailEls.context, jogo.contexto);
    setOpt(detailEls.publisherWrap, detailEls.publisher, jogo.publicadora);
    setOpt(detailEls.engineWrap, detailEls.engine, jogo.engine);
    setOpt(detailEls.distWrap, detailEls.dist, jogo.distribuicao);
    setOpt(detailEls.themeWrap, detailEls.theme, jogo.tematica);
    setOpt(detailEls.langsWrap, detailEls.langs, jogo.idiomas);
    setOpt(detailEls.iaWrap, detailEls.ia, jogo.uso_ia);

    detailEls.links.innerHTML = "";
    const entries = Object.entries(jogo.links || {}).filter(([, url]) => Boolean(url && String(url).trim()));
    const steamUrl = jogo.links && jogo.links.steam ? String(jogo.links.steam).trim() : "";
    const steamAppIdMatch = steamUrl.match(/\/app\/(\d+)/);

    if (entries.length > 0 || steamAppIdMatch) {
      detailEls.linksWrap.hidden = false;
      entries.forEach(([key, url]) => {
        const a = document.createElement("a");
        a.href = url.trim();
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `${STORE_LABELS[key] || key} ↗`;
        detailEls.links.appendChild(a);
      });
      if (steamAppIdMatch) {
        const g = document.createElement("a");
        g.href = `https://gamalytic.com/game/${steamAppIdMatch[1]}`;
        g.target = "_blank";
        g.rel = "noopener noreferrer";
        g.textContent = "Gamalytic ↗";
        detailEls.links.appendChild(g);
      }
    } else {
      detailEls.linksWrap.hidden = true;
    }

    const editLink = document.getElementById("detail-edit-link");
    if (editLink) {
      editLink.href = `./index.html?corrigir=${encodeURIComponent(jogo.id || "")}`;
    }

    detailEls.modal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = detailEls.modal.querySelector("[data-close-detail]");
    if (closeBtn) closeBtn.focus();
  }

  function closeDetailModal() {
    if (!detailEls.modal) return;
    detailEls.modal.hidden = true;
    document.body.style.overflow = "";
  }

  if (detailEls.modal) {
    detailEls.modal.addEventListener("click", (event) => {
      if (event.target === detailEls.modal || event.target.closest("[data-close-detail]")) {
        closeDetailModal();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && detailEls.modal && !detailEls.modal.hidden) {
      closeDetailModal();
    }
  });

  function wireGameLink(a, gameId) {
    a.href = `./index.html?jogo=${encodeURIComponent(gameId)}`;
    a.addEventListener("click", (e) => {
      const full = jogosById.get(gameId);
      if (full) {
        e.preventDefault();
        openDetailModal(full);
      }
    });
  }

  let currency = "USD";
  let revMode = "gross";
  const NET_FACTOR = 0.65;
  let usdToBrl = null;
  let rateSource = "";
  let cachedJogos = [];

  const currUsdBtn = document.getElementById("btn-curr-usd");
  const currBrlBtn = document.getElementById("btn-curr-brl");
  const modeGrossBtn = document.getElementById("btn-mode-gross");
  const modeNetBtn = document.getElementById("btn-mode-net");
  const rateInfoEl = document.getElementById("ar-rate-info");

  async function fetchLiveUsdBrl() {
    try {
      const r1 = await fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL", { cache: "no-store" });
      if (r1.ok) {
        const d1 = await r1.json();
        const bid = Number(d1 && d1.USDBRL && d1.USDBRL.bid);
        if (bid > 0) {
          rateSource = "AwesomeAPI";
          return bid;
        }
      }
    } catch {}
    const r2 = await fetch("https://open.er-api.com/v6/latest/USD", { cache: "no-store" });
    if (r2.ok) {
      const d2 = await r2.json();
      const rate = Number(d2 && d2.rates && d2.rates.BRL);
      if (rate > 0) {
        rateSource = "ExchangeRate-API";
        return rate;
      }
    }
    throw new Error("Cotação indisponível no momento");
  }

  function applyRevMode(usdValue) {
    const val = Number(usdValue) || 0;
    return revMode === "net" ? val * NET_FACTOR : val;
  }

  function convertMoney(usdValue) {
    const val = Number(usdValue) || 0;
    return currency === "BRL" && usdToBrl ? val * usdToBrl : val;
  }

  function fmtConverted(val) {
    if (currency === "BRL" && usdToBrl) {
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: val >= 100 ? 0 : 2,
      }).format(val);
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: val % 1 === 0 ? 0 : 2,
    }).format(val);
  }

  function fmtMoney(usdValue) {
    const val = convertMoney(usdValue);
    if (currency === "BRL" && usdToBrl) {
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: val >= 100 ? 0 : 2,
      }).format(val);
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: val % 1 === 0 ? 0 : 2,
    }).format(val);
  }

  function fmtMoneyCompact(usdValue) {
    const val = convertMoney(usdValue);
    if (val >= 1000) {
      const prefix = currency === "BRL" && usdToBrl ? "R$ " : "$";
      return `${prefix}${(val / 1000).toFixed(1).replace(/\.0$/, "")}K`;
    }
    return fmtMoney(usdValue);
  }

  function fmtNum(value) {
    return new Intl.NumberFormat("pt-BR").format(value);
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

  function kpi(container, value, label) {
    const d = document.createElement("div");
    d.className = "ar-kpi";
    const s = document.createElement("strong");
    s.textContent = value;
    const sp = document.createElement("span");
    sp.textContent = label;
    d.append(s, sp);
    container.appendChild(d);
  }

  function renderBars(el, items, valueFormatter) {
    if (!el) return;
    el.innerHTML = "";
    const max = Math.max(1, ...items.map((it) => it.maxValue ?? it.value));
    for (const item of items) {
      const row = document.createElement("div");
      row.className = "ar-row";
      if (item.title) row.title = item.title;

      const lbl = document.createElement(item.href || item.gameId ? "a" : "span");
      lbl.className = "ar-label";
      lbl.textContent = item.label;
      lbl.title = item.title || item.label;
      if (item.gameId) wireGameLink(lbl, item.gameId);
      else if (item.href) lbl.href = item.href;

      const track = document.createElement("div");
      track.className = "ar-track";
      const fill = document.createElement("div");
      fill.className = "ar-fill";
      track.appendChild(fill);

      if (item.minValue != null && item.maxValue != null && item.maxValue > item.minValue) {
        const minPct = Math.max(0, Math.min(100, (item.minValue / max) * 100));
        const maxPct = Math.max(minPct, Math.min(100, (item.maxValue / max) * 100));
        const whisker = document.createElement("div");
        whisker.className = "ar-whisker";
        whisker.style.left = `${minPct}%`;
        whisker.style.width = `${Math.max(1, maxPct - minPct)}%`;
        track.appendChild(whisker);
      }

      const val = document.createElement("span");
      val.className = "ar-val";
      val.textContent = valueFormatter(item.value);

      row.append(lbl, track, val);
      el.appendChild(row);
      const pct = Math.max(2, (item.value / max) * 100);
      fill.style.width = `${pct}%`;
    }
  }

  function renderCols(el, entries) {
    el.innerHTML = "";
    const max = Math.max(1, ...entries.map((e) => e[1]));
    for (const [label, val] of entries) {
      const col = document.createElement("div");
      col.className = "ar-col";
      col.title = `${label}: ${fmtMoney(val)}`;

      const v = document.createElement("span");
      v.className = "ar-colval";
      v.textContent = fmtMoneyCompact(val);

      const bar = document.createElement("div");
      bar.className = "ar-colbar";
      bar.style.height = `${Math.max(4, (val / max) * 145)}px`;

      const l = document.createElement("span");
      l.className = "ar-collabel";
      l.textContent = label;

      col.append(v, bar, l);
      el.appendChild(col);
    }
  }

  function renderAll() {
    const jogos = cachedJogos;
    if (!jogos.length) return;

    const unit = currency === "BRL" && usdToBrl ? "BRL" : "USD";
    const isNet = revMode === "net";
    const modeLabel = isNet ? "líquido est. ~65%" : "bruto est.";
    const h2Jogos = document.getElementById("ar-h2-jogos");
    const h2Anos = document.getElementById("ar-h2-anos");
    const h2Devs = document.getElementById("ar-h2-devs");
    const h2Preco = document.getElementById("ar-h2-preco");
    const thGross = document.getElementById("ar-th-gross");
    if (h2Jogos) h2Jogos.textContent = `Faturamento ${modeLabel} por jogo (${unit})`;
    if (h2Anos) h2Anos.textContent = `Faturamento ${modeLabel} por ano (${unit})`;
    if (h2Devs) h2Devs.textContent = `Faturamento ${modeLabel} por estúdio / desenvolvedor (${unit})`;
    if (h2Preco) h2Preco.textContent = `Faturamento ${modeLabel} por faixa de preço (${unit})`;
    if (thGross) thGross.textContent = isNet ? "Líquido est. (~65%)" : "Faturamento bruto est.";

    const anosValidos = jogos.map((j) => Number(j.ano)).filter((y) => y > 1900);
    const periodLabel = anosValidos.length
      ? `${Math.min(...anosValidos)}–${Math.max(...anosValidos)}`
      : "";

    const totalGross = applyRevMode(jogos.reduce((sum, j) => sum + (Number(j.gross_revenue_usd) || 0), 0));
    const totalMin = applyRevMode(jogos.reduce((sum, j) => sum + (Number(j.revenue_min_usd) || 0), 0));
    const totalMax = applyRevMode(jogos.reduce((sum, j) => sum + (Number(j.revenue_max_usd) || 0), 0));
    const totalCopies = jogos.reduce((sum, j) => sum + (Number(j.copies_sold_est) || 0), 0);
    const avgPrice = jogos.length
      ? jogos.reduce((sum, j) => sum + (Number(j.price_usd) || 0), 0) / jogos.length
      : 0;
    const totalReviews = jogos.reduce((sum, j) => sum + (Number(j.reviews) || 0), 0);

    const kpis = document.getElementById("ar-kpis");
    kpis.innerHTML = "";
    const periodPrefix = periodLabel ? `${periodLabel} · ` : "";
    kpi(
      kpis,
      fmtMoney(totalGross),
      `faturamento ${modeLabel} (${periodPrefix}${fmtMoneyCompact(totalMin)} – ${fmtMoneyCompact(totalMax)})`
    );
    kpi(kpis, fmtNum(totalCopies), "cópias estimadas vendidas");
    kpi(kpis, jogos.length, "jogos Steam lançados analisados");
    kpi(kpis, fmtMoney(avgPrice), `preço base médio (${unit})`);
    kpi(kpis, fmtNum(totalReviews), "avaliações acumuladas na Steam");

    renderBars(
      document.getElementById("ar-ch-jogos"),
      jogos.map((j) => {
        const rev = applyRevMode(j.gross_revenue_usd || 0);
        const minRev = applyRevMode(j.revenue_min_usd ?? j.gross_revenue_usd ?? 0);
        const maxRev = applyRevMode(j.revenue_max_usd ?? j.gross_revenue_usd ?? 0);
        return {
          label: j.titulo,
          value: convertMoney(rev),
          minValue: convertMoney(minRev),
          maxValue: convertMoney(maxRev),
          gameId: j.id,
          title: `${j.titulo} — ${fmtMoney(rev)} (faixa ${fmtMoneyCompact(minRev)} – ${fmtMoneyCompact(maxRev)})`,
        };
      }),
      fmtConverted
    );

    const yearMap = new Map();
    for (const j of jogos) {
      const y = String(j.ano || "—");
      yearMap.set(y, (yearMap.get(y) || 0) + applyRevMode(Number(j.gross_revenue_usd) || 0));
    }
    const yearEntries = [...yearMap.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));
    renderBars(
      document.getElementById("ar-ch-anos"),
      yearEntries.map(([y, rev]) => ({
        label: y,
        value: convertMoney(rev),
        title: `${y} — ${fmtMoney(rev)}`,
      })),
      fmtConverted
    );

    const byCopies = jogos
      .slice()
      .sort((a, b) => (b.copies_sold_est || 0) - (a.copies_sold_est || 0));
    renderBars(
      document.getElementById("ar-ch-copias"),
      byCopies.map((j) => ({
        label: j.titulo,
        value: j.copies_sold_est || 0,
        gameId: j.id,
        title: `${j.titulo} — ${j.copies_sold_label} cópias est.`,
      })),
      fmtNum
    );

    const devMap = new Map();
    for (const j of jogos) {
      const devs = String(j.estudio || "Não informado")
        .split(/[,;](?![^(]*\))/)
        .map((s) => s.trim())
        .filter(Boolean);
      const rev = applyRevMode(Number(j.gross_revenue_usd) || 0);
      const seen = new Set();
      for (const studio of devs.length ? devs : ["Não informado"]) {
        if (seen.has(studio)) continue;
        seen.add(studio);
        devMap.set(studio, (devMap.get(studio) || 0) + rev);
      }
    }
    const devEntries = [...devMap.entries()].sort((a, b) => b[1] - a[1]);
    renderBars(
      document.getElementById("ar-ch-devs"),
      devEntries.map(([studio, rev]) => ({
        label: studio,
        value: convertMoney(rev),
        href: `./index.html?estudio=${encodeURIComponent(studio)}`,
        title: `${studio} — ${fmtMoney(rev)}`,
      })),
      fmtConverted
    );

    // Price tier breakdown (USD base tier)
    const tiers = [
      { key: "low", label: "Até $4.99", count: 0, rev: 0 },
      { key: "mid", label: "$5 – $9.99", count: 0, rev: 0 },
      { key: "high", label: "$10+ (premium)", count: 0, rev: 0 },
    ];
    for (const j of jogos) {
      const p = Number(j.price_usd) || 0;
      const r = applyRevMode(Number(j.gross_revenue_usd) || 0);
      if (p < 5) {
        tiers[0].count += 1;
        tiers[0].rev += r;
      } else if (p < 10) {
        tiers[1].count += 1;
        tiers[1].rev += r;
      } else {
        tiers[2].count += 1;
        tiers[2].rev += r;
      }
    }
    const totalTierRev = tiers.reduce((s, t) => s + t.rev, 0) || 1;
    renderCols(
      document.getElementById("ar-ch-preco"),
      tiers.map((t) => {
        const share = Math.round((t.rev / totalTierRev) * 100);
        const shortLabel = t.label
          .replace("Até US$ 4.99", "Até $4.99")
          .replace("US$ 5 – 9.99", "$5–$9.99")
          .replace("US$ 10+", "$10+");
        return [`${shortLabel} (${t.count} · ${share}%)`, convertMoney(t.rev)];
      })
    );

    const tbody = document.getElementById("ar-tbody");
    tbody.innerHTML = "";
    for (const j of jogos) {
      const tr = document.createElement("tr");

      const tdTitulo = document.createElement("td");
      const linkJogo = document.createElement("a");
      linkJogo.textContent = j.titulo;
      wireGameLink(linkJogo, j.id);
      tdTitulo.appendChild(linkJogo);
      if (j.note) {
        const noteSpan = document.createElement("span");
        noteSpan.className = "ar-badge-note";
        noteSpan.textContent = j.note;
        tdTitulo.appendChild(noteSpan);
      }

      const tdEstudio = document.createElement("td");
      tdEstudio.textContent = j.estudio || "—";

      const tdAno = document.createElement("td");
      tdAno.className = "num";
      tdAno.textContent = j.ano || "—";

      const tdPreco = document.createElement("td");
      tdPreco.className = "num";
      tdPreco.textContent = j.price_usd != null ? fmtMoney(j.price_usd) : "—";

      const tdCopias = document.createElement("td");
      tdCopias.className = "num";
      tdCopias.textContent = j.copies_sold_label || fmtNum(j.copies_sold_est || 0);

      const tdReviews = document.createElement("td");
      tdReviews.className = "num";
      tdReviews.textContent = `${fmtNum(j.reviews || 0)} (${j.review_score || 0}%)`;

      const revVal = applyRevMode(j.gross_revenue_usd || 0);
      const tdGross = document.createElement("td");
      tdGross.className = "num";
      const strongGross = document.createElement("strong");
      strongGross.textContent = fmtMoney(revVal);
      tdGross.appendChild(strongGross);

      const tdRange = document.createElement("td");
      tdRange.textContent =
        j.revenue_min_usd != null && j.revenue_max_usd != null
          ? `${fmtMoneyCompact(applyRevMode(j.revenue_min_usd))} – ${fmtMoneyCompact(applyRevMode(j.revenue_max_usd))}`
          : j.revenue_range || "—";

      const tdLink = document.createElement("td");
      const gamLink = document.createElement("a");
      gamLink.href = `https://gamalytic.com/game/${encodeURIComponent(j.appid)}`;
      gamLink.target = "_blank";
      gamLink.rel = "noopener noreferrer";
      gamLink.textContent = "Gamalytic ↗";
      tdLink.appendChild(gamLink);

      tr.append(tdTitulo, tdEstudio, tdAno, tdPreco, tdCopias, tdReviews, tdGross, tdRange, tdLink);
      tbody.appendChild(tr);
    }

    if (typeof window.enhanceChartCards === "function") {
      window.enhanceChartCards();
    }
  }

  if (modeGrossBtn && modeNetBtn) {
    modeGrossBtn.addEventListener("click", () => {
      revMode = "gross";
      modeGrossBtn.classList.add("is-active");
      modeGrossBtn.setAttribute("aria-pressed", "true");
      modeNetBtn.classList.remove("is-active");
      modeNetBtn.setAttribute("aria-pressed", "false");
      renderAll();
    });

    modeNetBtn.addEventListener("click", () => {
      revMode = "net";
      modeNetBtn.classList.add("is-active");
      modeNetBtn.setAttribute("aria-pressed", "true");
      modeGrossBtn.classList.remove("is-active");
      modeGrossBtn.setAttribute("aria-pressed", "false");
      renderAll();
    });
  }

  if (currUsdBtn && currBrlBtn) {
    currUsdBtn.addEventListener("click", () => {
      currency = "USD";
      currUsdBtn.classList.add("is-active");
      currUsdBtn.setAttribute("aria-pressed", "true");
      currBrlBtn.classList.remove("is-active");
      currBrlBtn.setAttribute("aria-pressed", "false");
      if (rateInfoEl) rateInfoEl.textContent = "";
      renderAll();
    });

    currBrlBtn.addEventListener("click", async () => {
      currBrlBtn.disabled = true;
      if (rateInfoEl) rateInfoEl.textContent = "Consultando cotação atual do dólar...";
      try {
        usdToBrl = await fetchLiveUsdBrl();
        currency = "BRL";
        currBrlBtn.classList.add("is-active");
        currBrlBtn.setAttribute("aria-pressed", "true");
        currUsdBtn.classList.remove("is-active");
        currUsdBtn.setAttribute("aria-pressed", "false");
        const rateFormatted = usdToBrl.toFixed(2).replace(".", ",");
        if (rateInfoEl) {
          rateInfoEl.textContent = `Cotação do momento: US$ 1 = R$ ${rateFormatted} (${rateSource})`;
        }
        renderAll();
      } catch {
        if (rateInfoEl) {
          rateInfoEl.textContent = "Não foi possível obter a cotação do dólar agora.";
        }
      } finally {
        currBrlBtn.disabled = false;
      }
    });
  }

  Promise.all([
    fetchJsonWithRetry(DATA_URL, 3),
    fetchJsonWithRetry(CATALOG_URL, 2).catch(() => ({ jogos: [] })),
  ])
    .then(([data, catalog]) => {
      for (const j of catalog.jogos || []) {
        if (j && j.id) jogosById.set(j.id, j);
      }

      cachedJogos = (data.jogos || [])
        .slice()
        .sort((a, b) => (b.gross_revenue_usd || 0) - (a.gross_revenue_usd || 0));

      if (data.atualizado_em) {
        const [y, m, d] = String(data.atualizado_em).split("-");
        document.getElementById("ar-updated").textContent =
          `Coletado em: ${d}/${m}/${y} · Fonte: ${data.fonte || "Gamalytic"}`;
      }

      renderAll();
    })
    .catch(() => {
      document.getElementById("ar-updated").textContent = "Não foi possível carregar os dados de arrecadação.";
    });
})();
