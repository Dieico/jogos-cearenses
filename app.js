(() => {
  const CONTACT_EMAIL = "contato@jogoscearenses.com.br";
  const DATA_URL = "./data/jogos.json";

  const state = {
    jogos: [],
    atualizadoEm: "",
    busca: "",
    status: "",
    contexto: "",
    plataforma: "",
    loja: "",
    cidade: "",
    sortKey: "titulo",
    sortDir: "asc",
  };

  const els = {
    statJogos: document.getElementById("stat-jogos"),
    statEstudios: document.getElementById("stat-estudios"),
    statCidades: document.getElementById("stat-cidades"),
    searchInput: document.getElementById("search-input"),
    filterStatus: document.getElementById("filter-status"),
    filterContexto: document.getElementById("filter-contexto"),
    filterPlataforma: document.getElementById("filter-plataforma"),
    filterLoja: document.getElementById("filter-loja"),
    filterCidade: document.getElementById("filter-cidade"),
    clearSearchBtn: document.getElementById("clear-search-btn"),
    catalogTable: document.querySelector(".dir-table"),
    catalogTbody: document.getElementById("catalog-tbody"),
    sortButtons: document.querySelectorAll(".sort-btn"),
    errorState: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
    retryBtn: document.getElementById("retry-btn"),
    lastUpdated: document.getElementById("last-updated"),
    topLastUpdated: document.getElementById("top-last-updated"),
    topUpdatedSep: document.getElementById("top-updated-sep"),
    openAboutBtn: document.getElementById("open-about-btn"),
    aboutModal: document.getElementById("about-modal"),
    abntCitationText: document.getElementById("abnt-citation-text"),
    copyCitationBtn: document.getElementById("copy-citation-btn"),
    featuredRandom: document.getElementById("featured-random"),
    featuredCover: document.getElementById("featured-cover"),
    featuredTitle: document.getElementById("featured-title"),
    featuredMeta: document.getElementById("featured-meta"),
    featuredSynopsis: document.getElementById("featured-synopsis"),
    featuredKv: document.getElementById("featured-kv"),
    featuredLinks: document.getElementById("featured-links"),
    randomGameBtn: document.getElementById("random-game-btn"),
    downloadJsonBtn: document.getElementById("download-json-btn"),
    downloadModal: document.getElementById("download-modal"),
    downloadCurrentMeta: document.getElementById("download-current-meta"),
    downloadCurrentBtn: document.getElementById("download-current-btn"),
    downloadHistoryList: document.getElementById("download-history-list"),
    emailSubmitLink: document.getElementById("email-submit-link"),
    footerEmailLink: document.getElementById("footer-email-link"),
    contactModal: document.getElementById("contact-modal"),
    contactEmailText: document.getElementById("contact-email-text"),
    copyEmailBtn: document.getElementById("copy-email-btn"),
    gameSubmitForm: document.getElementById("game-submit-form"),
    gameSubmitBtn: document.getElementById("game-submit-btn"),
    gameSubmitFeedback: document.getElementById("game-submit-feedback"),

    detailModal: document.getElementById("detail-modal"),
    detailCover: document.getElementById("detail-cover"),
    detailStatus: document.getElementById("detail-status"),
    detailMetaInline: document.getElementById("detail-meta-inline"),
    detailTitle: document.getElementById("detail-title"),
    detailStudio: document.getElementById("detail-studio"),
    detailSynopsis: document.getElementById("detail-synopsis"),
    detailGenres: document.getElementById("detail-genres"),
    detailPlatforms: document.getElementById("detail-platforms"),
    detailContextWrap: document.getElementById("detail-context-wrap"),
    detailContext: document.getElementById("detail-context"),
    detailPublisherWrap: document.getElementById("detail-publisher-wrap"),
    detailPublisher: document.getElementById("detail-publisher"),
    detailEngineWrap: document.getElementById("detail-engine-wrap"),
    detailEngine: document.getElementById("detail-engine"),
    detailDistWrap: document.getElementById("detail-dist-wrap"),
    detailDist: document.getElementById("detail-dist"),
    detailThemeWrap: document.getElementById("detail-theme-wrap"),
    detailTheme: document.getElementById("detail-theme"),
    detailLangsWrap: document.getElementById("detail-langs-wrap"),
    detailLangs: document.getElementById("detail-langs"),
    detailIaWrap: document.getElementById("detail-ia-wrap"),
    detailIa: document.getElementById("detail-ia"),
    detailLinksWrap: document.getElementById("detail-links-wrap"),
    detailLinks: document.getElementById("detail-links"),
    shareDetailBtn: document.getElementById("share-detail-btn"),
    suggestCorrectionBtn: document.getElementById("suggest-correction-btn"),

    correctionModal: document.getElementById("correction-modal"),
    correctionForm: document.getElementById("correction-form"),
    correctionSubtitle: document.getElementById("correction-subtitle"),
    corrSubject: document.getElementById("corr-subject"),
    corrTitulo: document.getElementById("corr-titulo"),
    corrEstudio: document.getElementById("corr-estudio"),
    corrCidade: document.getElementById("corr-cidade"),
    corrData: document.getElementById("corr-data"),
    corrStatus: document.getElementById("corr-status"),
    corrPlataformas: document.getElementById("corr-plataformas"),
    corrContexto: document.getElementById("corr-contexto"),
    corrPublicadora: document.getElementById("corr-publicadora"),
    corrEngine: document.getElementById("corr-engine"),
    corrDistribuicao: document.getElementById("corr-distribuicao"),
    corrTematica: document.getElementById("corr-tematica"),
    corrIdiomas: document.getElementById("corr-idiomas"),
    corrIa: document.getElementById("corr-ia"),
    corrCapa: document.getElementById("corr-capa"),
    corrLinks: document.getElementById("corr-links"),
    corrSinopse: document.getElementById("corr-sinopse"),
    corrProva: document.getElementById("corr-prova"),
    correctionSubmitBtn: document.getElementById("correction-submit-btn"),
    correctionFeedback: document.getElementById("correction-feedback"),

    studioModal: document.getElementById("studio-modal"),
    studioModalTitle: document.getElementById("studio-modal-title"),
    studioModalMeta: document.getElementById("studio-modal-meta"),
    studioGamesList: document.getElementById("studio-games-list"),
    shareStudioBtn: document.getElementById("share-studio-btn"),

    heroTitle: document.getElementById("hero-title"),
    heroSubtitle: document.getElementById("hero-subtitle"),
  };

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

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function formatDateBR(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "";
    const [year, month, day] = isoDate.split("-");
    return `${day}/${month}/${year}`;
  }

  function initEmailLinks() {
    const subject = "Novo jogo / Correção - Jogos Cearenses";
    const body = [
      "Olá! Gostaria de enviar um jogo ou correção para o diretório Jogos Cearenses:",
      "",
      "Nome do jogo: ",
      "Autor: ",
      "Cidade (CE): ",
      "Ano: ",
      "Status (Lançado / Em desenvolvimento / Demo / Game Jam / Nome do Edital): ",
      "Plataformas: ",
      "Descrição / Sinopse: ",
      "Links (Steam / Itch.io / Site): ",
    ].join("\n");

    const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    if (els.emailSubmitLink) els.emailSubmitLink.href = mailtoHref;
    if (els.footerEmailLink) els.footerEmailLink.href = mailtoHref;
    if (els.contactEmailText) els.contactEmailText.textContent = CONTACT_EMAIL;
    if (els.gmailComposeLink) els.gmailComposeLink.href = gmailHref;
    if (els.mailtoFallbackLink) els.mailtoFallbackLink.href = mailtoHref;
  }

  function openContactModal() {
    if (!els.contactModal) return;
    els.contactModal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = els.contactModal.querySelector("[data-close-contact]");
    if (closeBtn) closeBtn.focus();
  }

  function closeContactModal() {
    if (!els.contactModal) return;
    els.contactModal.hidden = true;
    if (els.detailModal.hidden && els.studioModal.hidden && els.aboutModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  function parseList(val) {
    return (Array.isArray(val) ? val : [val])
      .flatMap((item) => String(item || "").split(/[,;](?![^(]*\))/))
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function parseDevelopers(estudioStr) {
    return parseList(estudioStr);
  }

  function updateStats(jogos) {
    const devs = new Set(
      jogos.flatMap((j) => parseList(j.estudio).map((d) => normalizeText(d))).filter(Boolean)
    );
    const cidades = new Set(
      jogos.flatMap((j) => parseList(j.cidade).map((c) => normalizeText(c))).filter(Boolean)
    );

    els.statJogos.textContent = String(jogos.length);
    els.statEstudios.textContent = String(devs.size);
    els.statCidades.textContent = String(cidades.size);
  }

  const STORE_LABELS = {
    steam: "Steam",
    itch: "Itch.io",
    google_play: "Google Play",
    site: "Site",
    instagram: "Instagram",
  };

  function getStoresText(links) {
    if (!links || typeof links !== "object") return "";
    return Object.entries(links)
      .filter(([, url]) => Boolean(url && String(url).trim()))
      .map(([key]) => STORE_LABELS[key] || key)
      .join(", ");
  }

  function escapeCsvCell(value) {
    const str = String(value ?? "");
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function getLinksList(links) {
    if (!links || typeof links !== "object") return [];
    return Object.values(links)
      .map((url) => String(url || "").trim())
      .filter(Boolean);
  }

  function downloadJson() {
    const list = getSortedGames();
    const payload = {
      atualizado_em: state.atualizadoEm,
      total: list.length,
      jogos: list,
    };
    const jsonContent = JSON.stringify(payload, null, 2);

    const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jogos-cearenses.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function closeDownloadModal() {
    if (!els.downloadModal) return;
    els.downloadModal.hidden = true;
    document.body.style.overflow = "";
  }

  async function openDownloadModal() {
    if (!els.downloadModal) {
      downloadJson();
      return;
    }
    const formatted = formatDateBR(state.atualizadoEm) || state.atualizadoEm || "data não informada";
    els.downloadCurrentMeta.innerHTML = `<strong>Atual (${formatted})</strong> — ${state.jogos.length} jogo(s) no catálogo`;
    els.downloadHistoryList.innerHTML = `<p class="download-empty">Carregando histórico...</p>`;
    els.downloadModal.hidden = false;
    document.body.style.overflow = "hidden";

    const closeBtn = els.downloadModal.querySelector("[data-close-download]");
    if (closeBtn) closeBtn.focus();

    try {
      const history = await fetchJsonWithRetry("./data/historico/index.json", 2);
      if (!Array.isArray(history) || history.length === 0) {
        els.downloadHistoryList.innerHTML = `<p class="download-empty">Nenhuma versão anterior arquivada ainda.</p>`;
        return;
      }
      els.downloadHistoryList.innerHTML = "";
      history.forEach((entry) => {
        const item = document.createElement("div");
        item.className = "download-history-item";

        const info = document.createElement("div");
        info.className = "download-history-info";

        const title = document.createElement("strong");
        title.textContent = `${entry.date || entry.file} (${entry.jogos ?? "?"} jogos)`;

        const sub = document.createElement("span");
        sub.textContent = entry.label || entry.file;
        sub.title = entry.label || entry.file;

        info.append(title, sub);

        const dlLink = document.createElement("a");
        dlLink.className = "link-btn";
        dlLink.href = `./data/historico/${encodeURIComponent(entry.file)}`;
        dlLink.download = entry.file;
        dlLink.textContent = "[baixar]";

        item.append(info, dlLink);
        els.downloadHistoryList.appendChild(item);
      });
    } catch {
      els.downloadHistoryList.innerHTML = `<p class="download-empty">Não foi possível carregar o histórico de versões.</p>`;
    }
  }

  function populateSelect(selectEl, items, defaultLabel, extraOptions = []) {
    if (!selectEl) return;
    const prevValue = selectEl.value;
    selectEl.innerHTML = "";

    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = defaultLabel;
    selectEl.appendChild(defaultOpt);

    items.forEach((item) => {
      const opt = document.createElement("option");
      opt.value = item;
      opt.textContent = item;
      selectEl.appendChild(opt);
    });

    extraOptions.forEach(({ value, label }) => {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      selectEl.appendChild(opt);
    });

    if (prevValue) selectEl.value = prevValue;
  }

  function populateFilters(jogos) {
    const statuses = Array.from(
      new Set(jogos.map((j) => (j.status ? String(j.status).trim() : "")).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "pt-BR"));

    const contextos = Array.from(
      new Set(jogos.flatMap((j) => parseList(j.contexto)))
    ).sort((a, b) => a.localeCompare(b, "pt-BR"));

    const plataformas = Array.from(
      new Set(jogos.flatMap((j) => parseList(j.plataformas)))
    ).sort((a, b) => a.localeCompare(b, "pt-BR"));

    const lojas = Array.from(
      new Set(
        jogos.flatMap((j) =>
          Object.entries(j.links || {})
            .filter(([, url]) => Boolean(url && String(url).trim()))
            .map(([key]) => STORE_LABELS[key] || key)
        )
      )
    ).sort((a, b) => a.localeCompare(b, "pt-BR"));

    const cidades = Array.from(
      new Set(jogos.flatMap((j) => parseList(j.cidade)))
    ).sort((a, b) => a.localeCompare(b, "pt-BR"));

    populateSelect(els.filterStatus, statuses, "Todos os status");
    populateSelect(els.filterContexto, contextos, "Todos os contextos", [
      { value: "__none__", label: "Sem contexto" },
    ]);
    populateSelect(els.filterPlataforma, plataformas, "Todas as plataformas");
    populateSelect(els.filterLoja, lojas, "Todas as lojas");
    populateSelect(els.filterCidade, cidades, "Todas as cidades");
  }

  function getFilteredAndSortedGames() {
    const query = normalizeText(state.busca);
    const filtered = state.jogos.filter((jogo) => {
      if (state.status && normalizeText(jogo.status) !== normalizeText(state.status)) {
        return false;
      }
      if (state.contexto === "__none__") {
        if (jogo.contexto && String(jogo.contexto).trim()) return false;
      } else if (
        state.contexto &&
        !parseList(jogo.contexto).some((c) => normalizeText(c) === normalizeText(state.contexto))
      ) {
        return false;
      }
      if (
        state.plataforma &&
        !parseList(jogo.plataformas).some((p) => normalizeText(p) === normalizeText(state.plataforma))
      ) {
        return false;
      }
      if (state.loja) {
        const gameStores = Object.entries(jogo.links || {})
          .filter(([, url]) => Boolean(url && String(url).trim()))
          .map(([key]) => normalizeText(STORE_LABELS[key] || key));
        if (!gameStores.includes(normalizeText(state.loja))) return false;
      }
      if (
        state.cidade &&
        !parseList(jogo.cidade).some((c) => normalizeText(c) === normalizeText(state.cidade))
      ) {
        return false;
      }
      if (query) {
        const haystack = normalizeText(
          [
            jogo.titulo,
            jogo.estudio,
            jogo.cidade,
            jogo.ano,
            jogo.status,
            jogo.contexto,
            jogo.engine,
            jogo.distribuicao,
            jogo.tematica,
            jogo.uso_ia,
            Array.isArray(jogo.idiomas) ? jogo.idiomas.join(" ") : jogo.idiomas,
            ...(jogo.generos || []),
            ...(jogo.plataformas || []),
            getStoresText(jogo.links),
          ].join(" ")
        );
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const { sortKey, sortDir } = state;
    const multiplier = sortDir === "asc" ? 1 : -1;

    return filtered.sort((a, b) => {
      if (sortKey === "ano") {
        const numA = Number(a.ano) || 0;
        const numB = Number(b.ano) || 0;
        if (numA !== numB) return (numA - numB) * multiplier;
        return String(a.titulo || "").localeCompare(String(b.titulo || ""), "pt-BR");
      }

      const valA = sortKey === "lojas" ? getStoresText(a.links) : String(a[sortKey] || "");
      const valB = sortKey === "lojas" ? getStoresText(b.links) : String(b[sortKey] || "");
      const cmp = valA.localeCompare(valB, "pt-BR", { sensitivity: "base" });
      if (cmp !== 0) return cmp * multiplier;
      return String(a.titulo || "").localeCompare(String(b.titulo || ""), "pt-BR");
    });
  }

  function getSortedGames() {
    return getFilteredAndSortedGames();
  }

  function updateSortHeaders() {
    els.sortButtons.forEach((btn) => {
      const key = btn.dataset.sort;
      const isActive = key === state.sortKey;
      const th = btn.closest("th");
      const indicator = btn.querySelector(".sort-indicator");

      btn.classList.toggle("is-active", isActive);
      if (th) {
        th.setAttribute("aria-sort", isActive ? (state.sortDir === "asc" ? "ascending" : "descending") : "none");
      }
      if (indicator) {
        indicator.textContent = isActive ? (state.sortDir === "asc" ? "▲" : "▼") : "";
      }
    });
  }

  function getInitials(title) {
    const words = String(title || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length === 0) return "—";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function buildCoverThumb(jogo) {
    const box = document.createElement("div");
    box.className = "cover-thumb";

    const renderFallback = () => {
      box.innerHTML = "";
      const span = document.createElement("span");
      span.className = "cover-thumb-fallback";
      span.textContent = getInitials(jogo.titulo);
      box.appendChild(span);
    };

    if (jogo.capa && String(jogo.capa).trim()) {
      const img = document.createElement("img");
      img.src = jogo.capa.trim();
      img.alt = `Capa de ${jogo.titulo || "jogo"}`;
      img.loading = "lazy";
      img.addEventListener("error", renderFallback);
      box.appendChild(img);
    } else {
      renderFallback();
    }

    return box;
  }

  const PT_MONTHS = {
    jan: 1,
    fev: 2,
    mar: 3,
    abr: 4,
    mai: 5,
    jun: 6,
    jul: 7,
    ago: 8,
    set: 9,
    out: 10,
    nov: 11,
    dez: 12,
  };

  function getExactDayKey(dataLancamento) {
    if (!dataLancamento) return null;
    const text = normalizeText(dataLancamento);
    const match = text.match(/\b(\d{1,2})\s*(?:de\s*)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z.]*\b/);
    if (!match) return null;
    const day = String(Number(match[1])).padStart(2, "0");
    const month = String(PT_MONTHS[match[2]] || 0).padStart(2, "0");
    return `${month}-${day}`;
  }

  function getDateSortKey(dataLancamento) {
    if (!dataLancamento) return Number.POSITIVE_INFINITY;
    const text = normalizeText(dataLancamento);

    // Ex: "14 mai. 2026" ou "21 jan 2021"
    const dayMonthMatch = text.match(/\b(\d{1,2})\s*(?:de\s*)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z.]*\b/);
    if (dayMonthMatch) {
      const day = Number(dayMonthMatch[1]) || 1;
      const month = PT_MONTHS[dayMonthMatch[2]] || 12;
      return month * 100 + day;
    }

    // Ex: "mai. 2026"
    const monthOnlyMatch = text.match(/\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z.]*\b/);
    if (monthOnlyMatch) {
      return (PT_MONTHS[monthOnlyMatch[1]] || 12) * 100 + 32;
    }

    // Ex: "1.º trimestre de 2027"
    const quarterMatch = text.match(/\b([1-4])[oº.]*\s*trimestre\b/);
    if (quarterMatch) {
      return Number(quarterMatch[1]) * 3 * 100 + 50;
    }

    return Number.POSITIVE_INFINITY;
  }

  function getReleaseLabel(jogo, fallbackYear) {
    if (jogo.data_lancamento && String(jogo.data_lancamento).trim()) {
      return String(jogo.data_lancamento).trim();
    }
    return jogo.ano ? String(jogo.ano) : fallbackYear || "";
  }

  function renderTimeline() {
    const byYear = new Map();
    state.jogos.forEach((jogo) => {
      const year = jogo.ano ? String(jogo.ano) : "Sem ano";
      if (!byYear.has(year)) byYear.set(year, []);
      byYear.get(year).push(jogo);
    });

    const years = Array.from(byYear.keys()).sort((a, b) => {
      const numA = Number(a);
      const numB = Number(b);
      if (Number.isFinite(numA) && Number.isFinite(numB)) return numA - numB;
      return a.localeCompare(b, "pt-BR");
    });

    els.timelineChart.innerHTML = "";
    if (years.length === 0) return;

    let zoom = 1;
    const MIN_ZOOM = 0.6;
    const MAX_ZOOM = 2.5;

    const toolbar = document.createElement("div");
    toolbar.className = "tl-toolbar";

    const yearJumps = document.createElement("div");
    yearJumps.className = "tl-year-jumps";

    const zoomControls = document.createElement("div");
    zoomControls.className = "tl-zoom-controls";

    const zoomOutBtn = document.createElement("button");
    zoomOutBtn.type = "button";
    zoomOutBtn.className = "tl-zoom-btn";
    zoomOutBtn.textContent = "[-]";
    zoomOutBtn.setAttribute("aria-label", "Diminuir zoom");

    const zoomReadout = document.createElement("span");
    zoomReadout.className = "tl-zoom-readout";
    zoomReadout.textContent = "100%";

    const zoomInBtn = document.createElement("button");
    zoomInBtn.type = "button";
    zoomInBtn.className = "tl-zoom-btn";
    zoomInBtn.textContent = "[+]";
    zoomInBtn.setAttribute("aria-label", "Aumentar zoom");

    const zoomResetBtn = document.createElement("button");
    zoomResetBtn.type = "button";
    zoomResetBtn.className = "tl-zoom-btn";
    zoomResetBtn.textContent = "[reset]";

    zoomControls.append(zoomOutBtn, zoomReadout, zoomInBtn, zoomResetBtn);
    toolbar.append(yearJumps, zoomControls);

    const setZoom = (nextZoom) => {
      zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(nextZoom * 100) / 100));
      els.timelineChart.style.setProperty("--tl-zoom", String(zoom));
      zoomReadout.textContent = `${Math.round(zoom * 100)}%`;
    };
    setZoom(1);

    zoomOutBtn.addEventListener("click", () => setZoom(zoom - 0.2));
    zoomInBtn.addEventListener("click", () => setZoom(zoom + 0.2));
    zoomResetBtn.addEventListener("click", () => setZoom(1));

    const scrollWrap = document.createElement("div");
    scrollWrap.className = "tl-axis-scroll";

    const track = document.createElement("div");
    track.className = "tl-track";

    const selectedStrip = document.createElement("div");
    selectedStrip.className = "tl-selected-strip";
    selectedStrip.hidden = true;

    const allBubbles = [];
    const yearGroupEls = new Map();
    let didDrag = false;

    const selectGame = (jogo, bubbleEl, nodeEl) => {
      allBubbles.forEach(({ bubble, node }) => {
        const active = bubble === bubbleEl;
        bubble.classList.toggle("is-selected", active);
        node.classList.toggle("is-selected", active);
      });

      selectedStrip.innerHTML = "";
      selectedStrip.hidden = false;

      const coverBox = document.createElement("div");
      coverBox.className = "tl-selected-cover";
      const renderCoverFallback = () => {
        coverBox.innerHTML = "";
        const span = document.createElement("span");
        span.className = "cover-thumb-fallback";
        span.textContent = getInitials(jogo.titulo);
        coverBox.appendChild(span);
      };
      if (jogo.capa && String(jogo.capa).trim()) {
        const img = document.createElement("img");
        img.src = jogo.capa.trim();
        img.alt = `Capa de ${jogo.titulo || "jogo"}`;
        img.addEventListener("error", renderCoverFallback);
        coverBox.appendChild(img);
      } else {
        renderCoverFallback();
      }

      const info = document.createElement("div");
      info.className = "tl-selected-info";

      const title = document.createElement("h3");
      title.className = "tl-selected-title";
      title.textContent = jogo.titulo || "Sem título";

      const meta1 = document.createElement("p");
      meta1.className = "tl-selected-meta";
      meta1.textContent = [jogo.estudio, jogo.cidade, getReleaseLabel(jogo), jogo.status]
        .filter(Boolean)
        .join(" · ");

      const lojas = getStoresText(jogo.links);
      const plataformas = (jogo.plataformas || []).join(", ");
      const meta2 = document.createElement("p");
      meta2.className = "tl-selected-meta";
      meta2.textContent = [
        plataformas ? `Plataformas: ${plataformas}` : "",
        lojas ? `Lojas: ${lojas}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      info.append(title, meta1);
      if (meta2.textContent) info.appendChild(meta2);
      selectedStrip.append(coverBox, info);
    };

    years.forEach((year) => {
      const jumpBtn = document.createElement("button");
      jumpBtn.type = "button";
      jumpBtn.className = "tl-jump-btn";
      jumpBtn.textContent = year;
      jumpBtn.addEventListener("click", () => {
        const target = yearGroupEls.get(year);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      });
      yearJumps.appendChild(jumpBtn);

      const jogosDoAno = byYear
        .get(year)
        .slice()
        .sort((a, b) => {
          const dateDiff = getDateSortKey(a.data_lancamento) - getDateSortKey(b.data_lancamento);
          if (dateDiff !== 0) return dateDiff;
          return String(a.titulo || "").localeCompare(String(b.titulo || ""), "pt-BR");
        });

      const group = document.createElement("div");
      group.className = "tl-year-group";
      yearGroupEls.set(year, group);

      const bubbles = document.createElement("div");
      bubbles.className = "tl-bubbles";

      // Agrupa jogos com a mesma data exata (dia/mês) para empilhar verticalmente
      const slots = [];
      const daySlotMap = new Map();
      jogosDoAno.forEach((jogo) => {
        const dayKey = getExactDayKey(jogo.data_lancamento);
        if (dayKey) {
          if (!daySlotMap.has(dayKey)) {
            const list = [];
            daySlotMap.set(dayKey, list);
            slots.push(list);
          }
          daySlotMap.get(dayKey).push(jogo);
        } else {
          slots.push([jogo]);
        }
      });

      slots.forEach((slotJogos) => {
        const node = document.createElement("div");
        node.className = "tl-bubble-node";

        const stack = document.createElement("div");
        stack.className = "tl-bubble-stack";

        slotJogos.forEach((jogo) => {
          const bubble = document.createElement("button");
          bubble.type = "button";
          bubble.className = "tl-bubble";
          bubble.setAttribute("aria-label", `${jogo.titulo || "Sem título"} (${year})`);

          const media = document.createElement("span");
          media.className = "tl-bubble-media";

          const renderInitials = () => {
            media.innerHTML = "";
            const span = document.createElement("span");
            span.className = "tl-bubble-initials";
            span.textContent = getInitials(jogo.titulo);
            media.appendChild(span);
          };

          if (jogo.capa && String(jogo.capa).trim()) {
            const img = document.createElement("img");
            img.src = jogo.capa.trim();
            img.alt = "";
            img.loading = "lazy";
            img.addEventListener("error", renderInitials);
            media.appendChild(img);
          } else {
            renderInitials();
          }

          const tooltip = document.createElement("span");
          tooltip.className = "tl-tooltip";
          tooltip.setAttribute("role", "tooltip");

          const ttTitle = document.createElement("strong");
          ttTitle.textContent = jogo.titulo || "Sem título";
          const ttMeta = document.createElement("span");
          ttMeta.textContent = [jogo.estudio, getReleaseLabel(jogo, year)].filter(Boolean).join(" · ");

          tooltip.append(ttTitle, ttMeta);
          bubble.append(media, tooltip);

          bubble.addEventListener("click", () => {
            if (didDrag) return;
            selectGame(jogo, bubble, node);
          });

          allBubbles.push({ bubble, node });
          stack.appendChild(bubble);
        });

        const stem = document.createElement("span");
        stem.className = "tl-stem";
        stem.setAttribute("aria-hidden", "true");

        const stemDot = document.createElement("span");
        stemDot.className = "tl-stem-dot";
        stemDot.setAttribute("aria-hidden", "true");

        node.append(stack, stem, stemDot);
        bubbles.appendChild(node);
      });

      const yearLabel = document.createElement("span");
      yearLabel.className = "tl-year-label";
      yearLabel.textContent = year;

      group.append(bubbles, yearLabel);
      track.appendChild(group);
    });

    // Zoom with mouse wheel over timeline
    scrollWrap.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const delta = event.deltaY < 0 ? 0.15 : -0.15;
        setZoom(zoom + delta);
      },
      { passive: false }
    );

    // Drag to pan horizontally
    let isDragging = false;
    let startX = 0;
    let startScrollLeft = 0;

    scrollWrap.addEventListener("mousedown", (event) => {
      if (event.button !== 0) return;
      isDragging = true;
      didDrag = false;
      startX = event.pageX;
      startScrollLeft = scrollWrap.scrollLeft;
      scrollWrap.classList.add("is-dragging");
    });

    window.addEventListener("mousemove", (event) => {
      if (!isDragging) return;
      const dx = event.pageX - startX;
      if (Math.abs(dx) > 5) didDrag = true;
      scrollWrap.scrollLeft = startScrollLeft - dx;
    });

    window.addEventListener("mouseup", () => {
      if (!isDragging) return;
      isDragging = false;
      scrollWrap.classList.remove("is-dragging");
      setTimeout(() => {
        didDrag = false;
      }, 0);
    });

    scrollWrap.appendChild(track);
    els.timelineChart.append(toolbar, scrollWrap, selectedStrip);
  }

  function openTimelineModal() {
    renderTimeline();
    els.timelineModal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = els.timelineModal.querySelector("[data-close-timeline]");
    if (closeBtn) closeBtn.focus();
  }

  function closeTimelineModal() {
    els.timelineModal.hidden = true;
    document.body.style.overflow = "";
  }

  function sanitizeColor(hex) {
    return /^#[0-9a-fA-F]{6}$/.test(hex || "") ? hex : "#2A4365";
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

      const title = document.createElement("span");
      title.className = "detail-cover-fallback-title";
      title.textContent = jogo.titulo || "Sem título";

      const studio = document.createElement("span");
      studio.className = "detail-cover-fallback-studio";
      studio.textContent = jogo.estudio || "Desenvolvedor independente";

      fallback.append(title, studio);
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

  let currentDetailGame = null;

  function setUrlParam(key, value) {
    if (!key || !value) return;
    const params = new URLSearchParams();
    params.set(key, value);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }

  function clearUrlParams() {
    if (window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  async function copyCurrentUrl(btn) {
    if (!btn) return;
    const url = window.location.href;
    const original = btn.textContent;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = url;
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      btn.textContent = "[link copiado!]";
      setTimeout(() => {
        btn.textContent = original;
      }, 2000);
    } catch {
      btn.textContent = "[erro ao copiar]";
      setTimeout(() => {
        btn.textContent = original;
      }, 2000);
    }
  }

  function openDetailModal(jogo) {
    currentDetailGame = jogo;
    if (jogo && jogo.id) {
      setUrlParam("jogo", jogo.id);
    }
    els.detailCover.innerHTML = "";
    els.detailCover.appendChild(buildDetailCover(jogo));

    els.detailStatus.innerHTML = "";
    if (jogo.status) {
      const statusBtn = document.createElement("button");
      statusBtn.type = "button";
      statusBtn.className = "cell-filter-btn";
      statusBtn.textContent = jogo.status;
      statusBtn.addEventListener("click", () => {
        closeDetailModal();
        openStatusModal(jogo.status);
      });
      els.detailStatus.appendChild(statusBtn);
    } else {
      els.detailStatus.textContent = "Sem status";
    }
    const inlineParts = [
      jogo.cidade ? `${jogo.cidade}, CE` : "",
      getReleaseLabel(jogo),
    ].filter(Boolean);
    els.detailMetaInline.textContent = inlineParts.join(" · ");

    els.detailTitle.textContent = jogo.titulo || "Sem título";
    els.detailStudio.innerHTML = "";
    const detailDevs = parseDevelopers(jogo.estudio);
    if (detailDevs.length > 0) {
      els.detailStudio.appendChild(document.createTextNode("Por "));
      detailDevs.forEach((devName, idx) => {
        if (idx > 0) els.detailStudio.appendChild(document.createTextNode(", "));
        const studioBtn = document.createElement("button");
        studioBtn.type = "button";
        studioBtn.className = "detail-studio-btn";
        studioBtn.textContent = devName;
        studioBtn.addEventListener("click", () => {
          closeDetailModal(true);
          openStudioModal(devName);
        });
        els.detailStudio.appendChild(studioBtn);
      });
    }

    if (jogo.sinopse && String(jogo.sinopse).trim()) {
      els.detailSynopsis.textContent = jogo.sinopse.trim();
      els.detailSynopsis.hidden = false;
    } else {
      els.detailSynopsis.textContent = "";
      els.detailSynopsis.hidden = true;
    }

    els.detailGenres.textContent = (jogo.generos || []).join(", ") || "—";
    els.detailPlatforms.innerHTML = "";
    const plats = jogo.plataformas || [];
    if (plats.length > 0) {
      plats.forEach((plat, idx) => {
        if (idx > 0) els.detailPlatforms.appendChild(document.createTextNode(", "));
        const platBtn = document.createElement("button");
        platBtn.type = "button";
        platBtn.className = "cell-filter-btn";
        platBtn.textContent = plat;
        platBtn.addEventListener("click", () => {
          closeDetailModal();
          openPlatformModal(plat);
        });
        els.detailPlatforms.appendChild(platBtn);
      });
    } else {
      els.detailPlatforms.textContent = "—";
    }

    const setOptionalField = (wrapEl, textEl, value) => {
      if (!wrapEl || !textEl) return;
      const formatted = Array.isArray(value)
        ? value.filter(Boolean).join(", ")
        : String(value || "").trim();
      if (formatted) {
        textEl.textContent = formatted;
        wrapEl.hidden = false;
      } else {
        textEl.textContent = "";
        wrapEl.hidden = true;
      }
    };

    if (els.detailContextWrap && els.detailContext) {
      els.detailContext.innerHTML = "";
      if (jogo.contexto && String(jogo.contexto).trim()) {
        const ctxText = String(jogo.contexto).trim();
        const ctxBtn = document.createElement("button");
        ctxBtn.type = "button";
        ctxBtn.className = "cell-filter-btn";
        ctxBtn.textContent = ctxText;
        ctxBtn.addEventListener("click", () => {
          closeDetailModal(true);
          openContextModal(ctxText);
        });
        els.detailContext.appendChild(ctxBtn);
        els.detailContextWrap.hidden = false;
      } else {
        els.detailContextWrap.hidden = true;
      }
    }

    setOptionalField(els.detailPublisherWrap, els.detailPublisher, jogo.publicadora);
    setOptionalField(els.detailEngineWrap, els.detailEngine, jogo.engine);
    setOptionalField(els.detailDistWrap, els.detailDist, jogo.distribuicao);
    setOptionalField(els.detailThemeWrap, els.detailTheme, jogo.tematica);
    setOptionalField(els.detailLangsWrap, els.detailLangs, jogo.idiomas);
    setOptionalField(els.detailIaWrap, els.detailIa, jogo.uso_ia);

    els.detailLinks.innerHTML = "";
    const entries = Object.entries(jogo.links || {}).filter(
      ([, url]) => Boolean(url && String(url).trim())
    );
    const steamUrl = jogo.links && jogo.links.steam ? String(jogo.links.steam).trim() : "";
    const steamAppIdMatch = steamUrl.match(/\/app\/(\d+)/);

    if (entries.length > 0 || steamAppIdMatch) {
      els.detailLinksWrap.hidden = false;
      entries.forEach(([key, url]) => {
        const a = document.createElement("a");
        a.href = url.trim();
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `${STORE_LABELS[key] || key} ↗`;
        els.detailLinks.appendChild(a);
      });
      if (steamAppIdMatch) {
        const gamalyticLink = document.createElement("a");
        gamalyticLink.href = `https://gamalytic.com/game/${steamAppIdMatch[1]}`;
        gamalyticLink.target = "_blank";
        gamalyticLink.rel = "noopener noreferrer";
        gamalyticLink.textContent = "Gamalytic ↗";
        els.detailLinks.appendChild(gamalyticLink);
      }
    } else {
      els.detailLinksWrap.hidden = true;
    }

    const VALIDACAO_LABELS = {
      nao_verificado: "Não verificado",
      parcialmente_verificado: "Parcialmente verificado",
      verificado: "Verificado",
      divergente: "Divergente",
    };
    let valWrap = document.getElementById("detail-validation-wrap");
    if (!valWrap && els.detailLinksWrap && els.detailLinksWrap.parentNode) {
      valWrap = document.createElement("div");
      valWrap.id = "detail-validation-wrap";
      valWrap.className = "detail-links-wrap";
      valWrap.style.fontSize = "0.85rem";
      valWrap.style.opacity = "0.85";
      els.detailLinksWrap.parentNode.insertBefore(valWrap, els.detailLinksWrap.nextSibling);
    }
    if (valWrap) {
      valWrap.innerHTML = "";
      const meta = jogo.metadados && typeof jogo.metadados === "object" ? jogo.metadados : {};
      const validacaoGeral = meta.validacao_geral ?? jogo.validacao_geral;
      const rawFontes = meta.fontes ?? jogo.fontes;
      const hasVal = Boolean(validacaoGeral);
      const fontesList = Array.isArray(rawFontes) ? rawFontes.filter((f) => f && f.url) : [];
      if (hasVal || fontesList.length > 0) {
        valWrap.hidden = false;
        const label = VALIDACAO_LABELS[validacaoGeral] || "Não verificado";
        const strong = document.createElement("strong");
        strong.textContent = "Validação: ";
        valWrap.appendChild(strong);
        const ultimaVal = meta.ultima_validacao ? String(meta.ultima_validacao).trim() : "";
        const valDateFmt = /^\d{4}-\d{2}-\d{2}$/.test(ultimaVal)
          ? ` (${ultimaVal.slice(8, 10)}/${ultimaVal.slice(5, 7)}/${ultimaVal.slice(0, 4)})`
          : "";
        const span = document.createElement("span");
        span.textContent = `${label}${valDateFmt}`;
        valWrap.appendChild(span);
      } else {
        valWrap.hidden = true;
      }
    }

    els.detailModal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = els.detailModal.querySelector("[data-close-detail]");
    if (closeBtn) closeBtn.focus();
  }

  function closeDetailModal(keepUrl = false) {
    els.detailModal.hidden = true;
    if (
      els.studioModal.hidden &&
      els.aboutModal.hidden &&
      (!els.correctionModal || els.correctionModal.hidden)
    ) {
      document.body.style.overflow = "";
      if (!keepUrl) clearUrlParams();
    }
  }

  function openCorrectionModal(jogo) {
    if (!jogo || !els.correctionModal) return;
    const titulo = jogo.titulo || "Sem título";

    if (els.correctionSubtitle) {
      els.correctionSubtitle.textContent = `Editando dados de: ${titulo}`;
    }
    if (els.corrSubject) {
      els.corrSubject.value = `Correção sugerida: ${titulo} - Jogos Cearenses`;
    }
    if (els.corrTitulo) els.corrTitulo.value = jogo.titulo || "";
    if (els.corrEstudio) els.corrEstudio.value = jogo.estudio || "";
    if (els.corrCidade) els.corrCidade.value = jogo.cidade || "";
    if (els.corrData) {
      els.corrData.value = jogo.data_lancamento || (jogo.ano ? String(jogo.ano) : "");
    }
    if (els.corrStatus) {
      const currentStatus = jogo.status ? String(jogo.status).trim() : "";
      if (currentStatus && !Array.from(els.corrStatus.options).some((opt) => opt.value === currentStatus)) {
        const opt = document.createElement("option");
        opt.value = currentStatus;
        opt.textContent = currentStatus;
        els.corrStatus.appendChild(opt);
      }
      els.corrStatus.value = currentStatus || "Lançado";
    }
    if (els.corrPlataformas) {
      els.corrPlataformas.value = (jogo.plataformas || []).join(", ");
    }
    if (els.corrContexto) {
      els.corrContexto.value = jogo.contexto || "";
    }
    if (els.corrPublicadora) els.corrPublicadora.value = jogo.publicadora || "";
    if (els.corrEngine) els.corrEngine.value = jogo.engine || "";
    if (els.corrDistribuicao) els.corrDistribuicao.value = jogo.distribuicao || "";
    if (els.corrTematica) els.corrTematica.value = jogo.tematica || "";
    if (els.corrIdiomas) els.corrIdiomas.value = jogo.idiomas || "";
    if (els.corrIa) {
      els.corrIa.value = jogo.uso_ia || "";
    }
    if (els.corrCapa) els.corrCapa.value = jogo.capa || "";
    if (els.corrLinks) {
      els.corrLinks.value = getLinksList(jogo.links).join("\n");
    }
    if (els.corrSinopse) els.corrSinopse.value = jogo.sinopse || "";
    if (els.corrProva) els.corrProva.value = "";
    if (els.correctionFeedback) els.correctionFeedback.textContent = "";

    els.correctionModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (els.corrProva) els.corrProva.focus();
  }

  function closeCorrectionModal() {
    if (!els.correctionModal) return;
    els.correctionModal.hidden = true;
    if (els.detailModal.hidden && els.studioModal.hidden && els.aboutModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  function formatAbntToday() {
    const months = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
    const now = new Date();
    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  function updateAbntCitation() {
    if (!els.abntCitationText) return;
    els.abntCitationText.textContent = `JOGOS CEARENSES. Diretório aberto de jogos digitais feitos no Ceará. Disponível em: <https://jogoscearenses.com.br>. Acesso em: ${formatAbntToday()}.`;
  }

  function openAboutModal() {
    updateAbntCitation();
    els.aboutModal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = els.aboutModal.querySelector("[data-close-about]");
    if (closeBtn) closeBtn.focus();
  }

  function closeAboutModal() {
    els.aboutModal.hidden = true;
    if (els.detailModal.hidden && els.studioModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  let currentFeaturedGame = null;

  function renderFeaturedRandom(avoidCurrent = false) {
    if (!els.featuredRandom || !state.jogos.length) return;
    let pool = state.jogos;
    if (avoidCurrent && currentFeaturedGame && pool.length > 1) {
      pool = pool.filter((j) => j !== currentFeaturedGame);
    }
    const jogo = pool[Math.floor(Math.random() * pool.length)];
    currentFeaturedGame = jogo;

    els.featuredCover.innerHTML = "";
    els.featuredCover.appendChild(buildDetailCover(jogo));

    els.featuredTitle.textContent = jogo.titulo || "Sem título";

    const pub = jogo.data_lancamento ? String(jogo.data_lancamento).trim() : jogo.ano ? String(jogo.ano) : "";
    const metaParts = [jogo.estudio, jogo.cidade, pub, jogo.status]
      .map((s) => String(s || "").trim())
      .filter(Boolean);
    els.featuredMeta.textContent = metaParts.join(" · ");

    const sinopse = String(jogo.sinopse || "").trim();
    if (sinopse) {
      els.featuredSynopsis.textContent = sinopse;
      els.featuredSynopsis.hidden = false;
    } else {
      els.featuredSynopsis.textContent = "";
      els.featuredSynopsis.hidden = true;
    }

    if (els.featuredKv) {
      els.featuredKv.innerHTML = "";
      const formatVal = (v) =>
        Array.isArray(v) ? v.filter(Boolean).join(", ") : String(v || "").trim();
      const kvItems = [
        ["Gêneros", formatVal(jogo.generos)],
        ["Plataformas", formatVal(jogo.plataformas)],
        ["Contexto", formatVal(jogo.contexto)],
        ["Publicadora", formatVal(jogo.publicadora)],
        ["Engine", formatVal(jogo.engine)],
        ["Distribuição", formatVal(jogo.distribuicao)],
        ["Temática", formatVal(jogo.tematica)],
        ["Idiomas", formatVal(jogo.idiomas)],
        ["IA", formatVal(jogo.uso_ia)],
      ].filter(([, val]) => Boolean(val));

      if (kvItems.length > 0) {
        els.featuredKv.hidden = false;
        kvItems.forEach(([label, val]) => {
          const item = document.createElement("span");
          item.className = "featured-kv-item";
          const strong = document.createElement("strong");
          strong.textContent = `${label}: `;
          item.append(strong, document.createTextNode(val));
          els.featuredKv.appendChild(item);
        });
      } else {
        els.featuredKv.hidden = true;
      }
    }

    els.featuredLinks.innerHTML = "";
    const entries = Object.entries(jogo.links || {}).filter(
      ([, url]) => Boolean(url && String(url).trim())
    );
    const steamUrl = jogo.links && jogo.links.steam ? String(jogo.links.steam).trim() : "";
    const steamAppIdMatch = steamUrl.match(/\/app\/(\d+)/);

    if (entries.length > 0 || steamAppIdMatch) {
      els.featuredLinks.hidden = false;
      entries.forEach(([key, url]) => {
        const a = document.createElement("a");
        a.href = url.trim();
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `${STORE_LABELS[key] || key} ↗`;
        els.featuredLinks.appendChild(a);
      });
      if (steamAppIdMatch) {
        const gamalyticLink = document.createElement("a");
        gamalyticLink.href = `https://gamalytic.com/game/${steamAppIdMatch[1]}`;
        gamalyticLink.target = "_blank";
        gamalyticLink.rel = "noopener noreferrer";
        gamalyticLink.textContent = "Gamalytic ↗";
        els.featuredLinks.appendChild(gamalyticLink);
      }
    } else {
      els.featuredLinks.hidden = true;
    }

    els.featuredRandom.hidden = false;
  }

  function openCollectionModal(titleText, metaText, jogosList) {
    const sorted = jogosList
      .slice()
      .sort(
        (a, b) =>
          (Number(b.ano) || 0) - (Number(a.ano) || 0) ||
          String(a.titulo || "").localeCompare(String(b.titulo || ""), "pt-BR")
      );

    els.studioModalTitle.textContent = titleText;
    els.studioModalMeta.textContent = metaText;
    els.studioGamesList.innerHTML = "";

    sorted.forEach((jogo) => {
      const item = document.createElement("div");
      item.className = "studio-game-item";

      const thumb = buildCoverThumb(jogo);

      const info = document.createElement("div");
      info.className = "studio-game-info";

      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.className = "game-link-btn";
      titleBtn.textContent = jogo.titulo || "Sem título";
      titleBtn.addEventListener("click", () => {
        closeStudioModal();
        openDetailModal(jogo);
      });

      const meta1 = document.createElement("p");
      meta1.className = "studio-game-meta";
      meta1.textContent = [jogo.estudio, jogo.ano, jogo.status].filter(Boolean).join(" · ");

      const plataformas = (jogo.plataformas || []).join(", ");
      const lojas = getStoresText(jogo.links);
      const meta2 = document.createElement("p");
      meta2.className = "studio-game-meta";
      meta2.textContent = [
        plataformas ? `Plataformas: ${plataformas}` : "",
        lojas ? `Lojas: ${lojas}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      info.append(titleBtn, meta1);
      if (meta2.textContent) info.appendChild(meta2);
      item.append(thumb, info);
      els.studioGamesList.appendChild(item);
    });

    els.studioModal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = els.studioModal.querySelector("[data-close-studio]");
    if (closeBtn) closeBtn.focus();
  }

  function openStudioModal(estudioName) {
    setUrlParam("estudio", estudioName);
    const targetNorm = normalizeText(estudioName);
    const matches = state.jogos.filter((j) =>
      parseDevelopers(j.estudio).some((d) => normalizeText(d) === targetNorm)
    );
    const cidades = Array.from(new Set(matches.map((j) => j.cidade).filter(Boolean)));
    const countLabel = `${matches.length} ${matches.length === 1 ? "jogo" : "jogos"}`;
    openCollectionModal(
      `Desenvolvedor: ${estudioName}`,
      [cidades.join(", "), countLabel].filter(Boolean).join(" · "),
      matches
    );
  }

  function openContextModal(contextName) {
    setUrlParam("contexto", contextName);
    const targetNorm = normalizeText(contextName);
    const matches = state.jogos.filter((j) =>
      parseList(j.contexto).some((c) => normalizeText(c) === targetNorm)
    );
    const countLabel = `${matches.length} ${matches.length === 1 ? "jogo" : "jogos"}`;
    openCollectionModal(`Contexto: ${contextName}`, countLabel, matches);
  }

  function openStatusModal(statusName) {
    setUrlParam("status", statusName);
    const targetNorm = normalizeText(statusName);
    const matches = state.jogos.filter((j) => normalizeText(j.status) === targetNorm);
    const countLabel = `${matches.length} ${matches.length === 1 ? "jogo" : "jogos"}`;
    openCollectionModal(`Status: ${statusName}`, countLabel, matches);
  }

  function openPlatformModal(platformName) {
    setUrlParam("plataforma", platformName);
    const targetNorm = normalizeText(platformName);
    const matches = state.jogos.filter((j) =>
      parseList(j.plataformas).some((p) => normalizeText(p) === targetNorm)
    );
    const countLabel = `${matches.length} ${matches.length === 1 ? "jogo" : "jogos"}`;
    openCollectionModal(`Plataforma: ${platformName}`, countLabel, matches);
  }

  function openCityModal(cityName) {
    setUrlParam("cidade", cityName);
    const targetNorm = normalizeText(cityName);
    const matches = state.jogos.filter((j) =>
      parseList(j.cidade).some((c) => normalizeText(c) === targetNorm)
    );
    const countLabel = `${matches.length} ${matches.length === 1 ? "jogo" : "jogos"}`;
    openCollectionModal(`Cidade: ${cityName}`, countLabel, matches);
  }

  function openStoreModal(storeLabel) {
    const targetNorm = normalizeText(storeLabel);
    const matches = state.jogos.filter((j) =>
      Object.entries(j.links || {})
        .filter(([, url]) => Boolean(url && String(url).trim()))
        .some(([key]) => normalizeText(STORE_LABELS[key] || key) === targetNorm)
    );
    const countLabel = `${matches.length} ${matches.length === 1 ? "jogo" : "jogos"}`;
    openCollectionModal(`Loja: ${storeLabel}`, countLabel, matches);
  }

  function closeStudioModal(keepUrl = false) {
    els.studioModal.hidden = true;
    if (els.detailModal.hidden && els.aboutModal.hidden) {
      document.body.style.overflow = "";
      if (!keepUrl) clearUrlParams();
    }
  }

  function handleInitialDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const corrigirId = params.get("corrigir");
    if (corrigirId) {
      const found = state.jogos.find((j) => j.id === corrigirId);
      if (found) {
        openDetailModal(found);
        openCorrectionModal(found);
      }
      return;
    }
    const jogoId = params.get("jogo");
    if (jogoId) {
      const found = state.jogos.find((j) => j.id === jogoId);
      if (found) openDetailModal(found);
      return;
    }
    const estudio = params.get("estudio");
    if (estudio) {
      openStudioModal(estudio);
      return;
    }
    const status = params.get("status");
    if (status) {
      openStatusModal(status);
      return;
    }
    const plataforma = params.get("plataforma");
    if (plataforma) {
      openPlatformModal(plataforma);
      return;
    }
    const contexto = params.get("contexto");
    if (contexto) {
      openContextModal(contexto);
      return;
    }
    const cidade = params.get("cidade");
    if (cidade) {
      openCityModal(cidade);
      return;
    }
    if (window.location.hash === "#sobre") {
      openAboutModal();
    } else if (window.location.hash === "#enviar") {
      openContactModal();
    }
  }

  function createTableRow(jogo) {
    const tr = document.createElement("tr");
    tr.dataset.jogoId = jogo.id || "";

    // Capa
    const tdCapa = document.createElement("td");
    tdCapa.className = "col-cover";
    tdCapa.appendChild(buildCoverThumb(jogo));

    // Jogo (clicável para abrir modal de detalhes)
    const tdJogo = document.createElement("td");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-link-btn";

    const marker = document.createElement("span");
    marker.className = "row-marker";
    marker.setAttribute("aria-hidden", "true");
    marker.textContent = "▸";
    btn.appendChild(marker);

    const nameSpan = document.createElement("span");
    nameSpan.textContent = jogo.titulo || "Sem título";
    btn.appendChild(nameSpan);
    btn.addEventListener("click", () => openDetailModal(jogo));
    tdJogo.appendChild(btn);

    // Desenvolvedor(es) (cada nome separado por vírgula clicável)
    const tdEstudio = document.createElement("td");
    const rowDevs = parseDevelopers(jogo.estudio);
    if (rowDevs.length > 0) {
      rowDevs.forEach((devName, idx) => {
        if (idx > 0) tdEstudio.appendChild(document.createTextNode(", "));
        const studioBtn = document.createElement("button");
        studioBtn.type = "button";
        studioBtn.className = "studio-link-btn";
        studioBtn.textContent = devName;
        studioBtn.addEventListener("click", () => openStudioModal(devName));
        tdEstudio.appendChild(studioBtn);
      });
    } else {
      tdEstudio.textContent = "—";
    }

    // Cidade
    const tdCidade = document.createElement("td");
    tdCidade.className = "cell-muted";
    tdCidade.textContent = jogo.cidade || "—";

    // Publicação (ano)
    const tdAno = document.createElement("td");
    tdAno.className = "col-num cell-muted";
    tdAno.textContent = jogo.ano ? String(jogo.ano) : "—";

    // Status
    const tdStatus = document.createElement("td");
    tdStatus.className = "cell-status";
    if (jogo.status && String(jogo.status).trim()) {
      const statusBtn = document.createElement("button");
      statusBtn.type = "button";
      statusBtn.className = "cell-filter-btn";
      statusBtn.textContent = jogo.status;
      statusBtn.addEventListener("click", () => openStatusModal(jogo.status));
      tdStatus.appendChild(statusBtn);
    } else {
      tdStatus.textContent = "—";
    }

    // Contexto
    const tdContexto = document.createElement("td");
    tdContexto.className = "cell-muted";
    const ctxItems = parseList(jogo.contexto);
    if (ctxItems.length > 0) {
      ctxItems.forEach((ctxText, idx) => {
        if (idx > 0) tdContexto.appendChild(document.createTextNode(", "));
        const ctxBtn = document.createElement("button");
        ctxBtn.type = "button";
        ctxBtn.className = "cell-filter-btn";
        ctxBtn.textContent = ctxText;
        ctxBtn.addEventListener("click", () => openContextModal(ctxText));
        tdContexto.appendChild(ctxBtn);
      });
    } else {
      tdContexto.textContent = "—";
    }

    // Plataformas
    const tdPlat = document.createElement("td");
    tdPlat.className = "cell-muted";
    const plats = parseList(jogo.plataformas);
    if (plats.length > 0) {
      plats.forEach((plat, idx) => {
        if (idx > 0) tdPlat.appendChild(document.createTextNode(", "));
        const platBtn = document.createElement("button");
        platBtn.type = "button";
        platBtn.className = "cell-filter-btn";
        platBtn.textContent = plat;
        platBtn.addEventListener("click", () => openPlatformModal(plat));
        tdPlat.appendChild(platBtn);
      });
    } else {
      tdPlat.textContent = "—";
    }

    // Lojas
    const tdLojas = document.createElement("td");
    tdLojas.className = "cell-muted";
    const storeEntries = Object.entries(jogo.links || {}).filter(
      ([, url]) => Boolean(url && String(url).trim())
    );
    if (storeEntries.length > 0) {
      storeEntries.forEach(([key, url], idx) => {
        if (idx > 0) tdLojas.appendChild(document.createTextNode(", "));
        const storeLink = document.createElement("a");
        storeLink.href = String(url).trim();
        storeLink.target = "_blank";
        storeLink.rel = "noopener noreferrer";
        storeLink.textContent = STORE_LABELS[key] || key;
        tdLojas.appendChild(storeLink);
      });
    } else {
      tdLojas.textContent = "—";
    }

    tr.append(tdCapa, tdJogo, tdEstudio, tdCidade, tdAno, tdStatus, tdContexto, tdPlat, tdLojas);
    return tr;
  }

  function renderCatalog() {
    updateSortHeaders();
    const hasAnyFilter = Boolean(
      state.busca ||
        state.status ||
        state.contexto ||
        state.plataforma ||
        state.loja ||
        state.cidade
    );
    els.clearSearchBtn.hidden = !hasAnyFilter;

    const sorted = getFilteredAndSortedGames();
    els.catalogTbody.innerHTML = "";

    if (sorted.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 9;
      td.className = "empty-row-cell";
      td.textContent = state.busca
        ? `Nenhum jogo encontrado para "${state.busca}".`
        : hasAnyFilter
        ? "Nenhum jogo encontrado para os filtros selecionados."
        : "Nenhum jogo catalogado.";
      tr.appendChild(td);
      els.catalogTbody.appendChild(tr);
      return;
    }

    const fragment = document.createDocumentFragment();
    sorted.forEach((jogo) => fragment.appendChild(createTableRow(jogo)));
    els.catalogTbody.appendChild(fragment);
  }

  async function loadCatalog() {
    els.errorState.hidden = true;

    try {
      const data = await fetchJsonWithRetry(DATA_URL, 3);
      state.jogos = Array.isArray(data.jogos) ? data.jogos : [];
      state.atualizadoEm = data.atualizado_em || "";

      updateStats(state.jogos);
      populateFilters(state.jogos);
      const formattedDate = formatDateBR(state.atualizadoEm);
      if (formattedDate) {
        els.lastUpdated.textContent = `Última atualização: ${formattedDate}.`;
        if (els.topLastUpdated) {
          els.topLastUpdated.innerHTML = `Última atualização: <strong>${formattedDate}</strong>`;
          els.topLastUpdated.hidden = false;
        }
        if (els.topUpdatedSep) els.topUpdatedSep.hidden = false;
      } else {
        els.lastUpdated.textContent = "";
        if (els.topLastUpdated) els.topLastUpdated.hidden = true;
        if (els.topUpdatedSep) els.topUpdatedSep.hidden = true;
      }
      renderFeaturedRandom(false);
      renderCatalog();
      handleInitialDeepLink();
    } catch (error) {
      els.catalogTbody.innerHTML = "";
      els.errorMessage.textContent =
        "Não foi possível ler data/jogos.json. Rode um servidor local simples (ex.: python -m http.server 8000).";
      els.errorState.hidden = false;
      console.error(error);
    }
  }

  function bindEvents() {
    els.openAboutBtn.addEventListener("click", openAboutModal);
    if (els.randomGameBtn) {
      els.randomGameBtn.addEventListener("click", () => renderFeaturedRandom(true));
    }
    if (els.downloadJsonBtn) els.downloadJsonBtn.addEventListener("click", openDownloadModal);
    if (els.downloadCurrentBtn) els.downloadCurrentBtn.addEventListener("click", downloadJson);
    els.retryBtn.addEventListener("click", loadCatalog);

    els.searchInput.addEventListener("input", (event) => {
      state.busca = event.target.value;
      renderCatalog();
    });

    if (els.filterStatus) {
      els.filterStatus.addEventListener("change", (e) => {
        state.status = e.target.value;
        renderCatalog();
      });
    }
    if (els.filterContexto) {
      els.filterContexto.addEventListener("change", (e) => {
        state.contexto = e.target.value;
        renderCatalog();
      });
    }
    if (els.filterPlataforma) {
      els.filterPlataforma.addEventListener("change", (e) => {
        state.plataforma = e.target.value;
        renderCatalog();
      });
    }
    if (els.filterLoja) {
      els.filterLoja.addEventListener("change", (e) => {
        state.loja = e.target.value;
        renderCatalog();
      });
    }
    if (els.filterCidade) {
      els.filterCidade.addEventListener("change", (e) => {
        state.cidade = e.target.value;
        renderCatalog();
      });
    }

    els.clearSearchBtn.addEventListener("click", () => {
      state.busca = "";
      state.status = "";
      state.contexto = "";
      state.plataforma = "";
      state.loja = "";
      state.cidade = "";
      els.searchInput.value = "";
      if (els.filterStatus) els.filterStatus.value = "";
      if (els.filterContexto) els.filterContexto.value = "";
      if (els.filterPlataforma) els.filterPlataforma.value = "";
      if (els.filterLoja) els.filterLoja.value = "";
      if (els.filterCidade) els.filterCidade.value = "";
      els.searchInput.focus();
      renderCatalog();
    });

    els.detailModal.addEventListener("click", (event) => {
      if (event.target === els.detailModal || event.target.closest("[data-close-detail]")) {
        closeDetailModal();
      }
    });

    els.studioModal.addEventListener("click", (event) => {
      if (event.target === els.studioModal || event.target.closest("[data-close-studio]")) {
        closeStudioModal();
      }
    });

    els.aboutModal.addEventListener("click", (event) => {
      if (event.target === els.aboutModal || event.target.closest("[data-close-about]")) {
        closeAboutModal();
      }
    });

    if (els.downloadModal) {
      els.downloadModal.addEventListener("click", (event) => {
        if (event.target === els.downloadModal || event.target.closest("[data-close-download]")) {
          closeDownloadModal();
        }
      });
    }

    const handleOpenContact = (event) => {
      event.preventDefault();
      openContactModal();
    };
    if (els.emailSubmitLink) els.emailSubmitLink.addEventListener("click", handleOpenContact);
    if (els.footerEmailLink) els.footerEmailLink.addEventListener("click", handleOpenContact);

    if (els.contactModal) {
      els.contactModal.addEventListener("click", (event) => {
        if (event.target === els.contactModal || event.target.closest("[data-close-contact]")) {
          closeContactModal();
        }
      });
    }

    if (els.copyEmailBtn) {
      els.copyEmailBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(CONTACT_EMAIL);
          const original = els.copyEmailBtn.textContent;
          els.copyEmailBtn.textContent = "Copiado!";
          setTimeout(() => {
            els.copyEmailBtn.textContent = original;
          }, 1800);
        } catch {
          els.copyEmailBtn.textContent = "Selecione e copie";
          setTimeout(() => {
            els.copyEmailBtn.textContent = "[copiar e-mail]";
          }, 2000);
        }
      });
    }

    if (els.copyCitationBtn && els.abntCitationText) {
      updateAbntCitation();
      els.copyCitationBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(els.abntCitationText.textContent);
          const original = els.copyCitationBtn.textContent;
          els.copyCitationBtn.textContent = "Copiado!";
          setTimeout(() => {
            els.copyCitationBtn.textContent = original;
          }, 1800);
        } catch {
          els.copyCitationBtn.textContent = "Selecione e copie";
          setTimeout(() => {
            els.copyCitationBtn.textContent = "[copiar citação]";
          }, 2000);
        }
      });
    }

    if (els.gameSubmitForm) {
      els.gameSubmitForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!els.gameSubmitForm.reportValidity()) return;

        els.gameSubmitBtn.disabled = true;
        els.gameSubmitBtn.textContent = "Enviando...";
        els.gameSubmitFeedback.textContent = "";

        try {
          const formData = new FormData(els.gameSubmitForm);
          const response = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
            method: "POST",
            headers: { Accept: "application/json" },
            body: formData,
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          els.gameSubmitFeedback.textContent = "Enviado! Obrigado por contribuir.";
          els.gameSubmitForm.reset();
        } catch {
          els.gameSubmitFeedback.textContent =
            "Não foi possível enviar agora. Você pode mandar direto para contato@jogoscearenses.com.br.";
        } finally {
          els.gameSubmitBtn.disabled = false;
          els.gameSubmitBtn.textContent = "Enviar jogo";
        }
      });
    }

    if (els.shareDetailBtn) {
      els.shareDetailBtn.addEventListener("click", () => copyCurrentUrl(els.shareDetailBtn));
    }

    if (els.shareStudioBtn) {
      els.shareStudioBtn.addEventListener("click", () => copyCurrentUrl(els.shareStudioBtn));
    }

    if (els.suggestCorrectionBtn) {
      els.suggestCorrectionBtn.addEventListener("click", () => {
        if (!currentDetailGame) return;
        const gameToEdit = currentDetailGame;
        closeDetailModal();
        openCorrectionModal(gameToEdit);
      });
    }

    if (els.correctionModal) {
      els.correctionModal.addEventListener("click", (event) => {
        if (event.target === els.correctionModal || event.target.closest("[data-close-correction]")) {
          closeCorrectionModal();
        }
      });
    }

    if (els.correctionForm) {
      els.correctionForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!els.correctionForm.reportValidity()) return;

        els.correctionSubmitBtn.disabled = true;
        els.correctionSubmitBtn.textContent = "Enviando...";
        els.correctionFeedback.textContent = "";

        try {
          const formData = new FormData(els.correctionForm);
          const response = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
            method: "POST",
            headers: { Accept: "application/json" },
            body: formData,
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          els.correctionFeedback.textContent =
            "Correção enviada! Obrigado por ajudar a manter o acervo atualizado.";
        } catch {
          els.correctionFeedback.textContent =
            "Não foi possível enviar agora. Você pode mandar direto para contato@jogoscearenses.com.br.";
        } finally {
          els.correctionSubmitBtn.disabled = false;
          els.correctionSubmitBtn.textContent = "Enviar correção";
        }
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!els.detailModal.hidden) closeDetailModal();
        if (!els.studioModal.hidden) closeStudioModal();
        if (!els.aboutModal.hidden) closeAboutModal();
        if (els.downloadModal && !els.downloadModal.hidden) closeDownloadModal();
        if (els.contactModal && !els.contactModal.hidden) closeContactModal();
        if (els.correctionModal && !els.correctionModal.hidden) closeCorrectionModal();
      }
    });

    els.sortButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.sort;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortKey = key;
          state.sortDir = "asc";
        }
        renderCatalog();
      });
    });
  }

  const subForm = document.getElementById("game-submit-form");
  if (subForm) {
    const syncFilled = (el) => {
      if (!el) return;
      el.classList.toggle("is-filled", Boolean(String(el.value || "").trim()));
    };
    subForm.querySelectorAll("input, select, textarea").forEach((el) => {
      syncFilled(el);
      el.addEventListener("input", () => syncFilled(el));
      el.addEventListener("change", () => syncFilled(el));
    });

    const autorTipo = document.getElementById("sub-autor-tipo");
    const autorNome = document.getElementById("sub-autor-nome");
    if (autorTipo && autorNome) {
      const updateAutorLock = () => {
        const hasTipo = Boolean(autorTipo.value);
        autorNome.disabled = !hasTipo;
        autorNome.placeholder = hasTipo ? "Ex: Sol & Pixel" : "Escolha o tipo primeiro";
      };
      updateAutorLock();
      autorTipo.addEventListener("change", updateAutorLock);
    }

    const statusSel = document.getElementById("sub-status");
    const dataInput = document.getElementById("sub-data-lancamento");
    if (statusSel && dataInput) {
      const updateDateLock = () => {
        const hasStatus = Boolean(statusSel.value);
        dataInput.disabled = !hasStatus;
        dataInput.placeholder = hasStatus ? "Ex: 09/01/2026 ou 2026" : "Escolha o status primeiro";
      };
      updateDateLock();
      statusSel.addEventListener("change", updateDateLock);
    }

    const genInput = document.getElementById("sub-genero");
    const genPrev = document.getElementById("sub-genero-preview");
    if (genInput && genPrev) {
      const updateGenPreview = () => {
        const parts = genInput.value.split(",").map((s) => s.trim()).filter(Boolean);
        if (!parts.length) {
          genPrev.innerHTML = "";
          return;
        }
        const [first, ...rest] = parts;
        genPrev.innerHTML = `Gênero principal: <strong>${first}</strong>` + (rest.length ? ` · Subgêneros: ${rest.join(", ")}` : "");
      };
      genInput.addEventListener("input", updateGenPreview);
    }

    const engSel = document.getElementById("sub-engine-select");
    const engCustom = document.getElementById("sub-engine-custom");
    if (engSel && engCustom) {
      engSel.addEventListener("change", () => {
        const isOther = engSel.value === "__outra__";
        engCustom.style.display = isOther ? "block" : "none";
        engCustom.required = isOther;
        if (isOther) engCustom.name = "Engine / Tecnologia";
        else engCustom.removeAttribute("name");
      });
    }
  }

  const subFetchBtn = document.getElementById("sub-fetch-btn");
  if (subFetchBtn) {
    subFetchBtn.addEventListener("click", async () => {
      const linkInput = document.getElementById("sub-link-principal");
      const linksArea = document.querySelector('#game-submit-form textarea[name="links"]');
      const msg = document.getElementById("sub-fetch-msg");
      const url = linkInput ? linkInput.value.trim() : "";
      if (!url) {
        if (msg) msg.textContent = "Informe um link válido antes de puxar dados.";
        return;
      }
      if (linksArea && !linksArea.value.includes(url)) {
        linksArea.value = linksArea.value.trim() ? `${linksArea.value.trim()}\n${url}` : url;
        linksArea.dispatchEvent(new Event("input"));
      }
      const isLocal = ["127.0.0.1", "localhost"].includes(window.location.hostname);
      if (!isLocal) {
        if (msg) msg.textContent = "Link adicionado aos links extras. Preencha os dados básicos abaixo.";
        return;
      }
      if (msg) msg.textContent = "Puxando dados...";
      try {
        const endpoint = url.includes("steampowered.com")
          ? "/api/import-steam"
          : url.includes("itch.io")
            ? "/api/import-itch"
            : null;
        if (!endpoint) {
          if (msg) msg.textContent = "Link adicionado aos links extras (extração automática suporta Steam e itch.io).";
          return;
        }
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, itch_url: url, steam_input: url }),
        });
        const payload = await res.json();
        const data = payload.jogo || payload;
        if (!res.ok || payload.error) {
          if (msg) msg.textContent = payload.error || "Não foi possível extrair os dados automaticamente.";
          return;
        }
        const setVal = (sel, val) => {
          const el = document.querySelector(`#game-submit-form ${sel}`);
          if (el && val) {
            el.value = val;
            el.dispatchEvent(new Event("input"));
            el.dispatchEvent(new Event("change"));
          }
        };
        setVal('input[name="Nome do jogo"]', data.titulo || data.name);
        if (url.includes("steampowered.com")) setVal('#sub-autor-tipo', "Estúdio");
        else if (url.includes("itch.io")) setVal('#sub-autor-tipo', "Desenvolvedor");
        setVal('#sub-autor-nome', data.estudio || data.developer);
        setVal('select[name="status"]', data.status || "Lançado");
        setVal('input[name="Data de lançamento"]', data.data_lancamento || data.ano);
        setVal('input[name="Plataformas"]', Array.isArray(data.plataformas) ? data.plataformas.join(", ") : data.plataformas);
        setVal('input[name="Gênero"]', Array.isArray(data.generos) ? data.generos.join(", ") : data.generos);
        setVal('input[name="capa"]', data.capa || data.header_image);
        setVal('textarea[name="Descrição / Sinopse"]', data.sinopse || data.short_description);
        if (msg) msg.textContent = "Dados extraídos e preenchidos!";
      } catch {
        if (msg) msg.textContent = "Link adicionado aos links extras. Preencha os dados manualmente.";
      }
    });
  }

  initEmailLinks();
  bindEvents();
  loadCatalog();
})();
