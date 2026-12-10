(() => {
  const CONTACT_EMAIL = "contato@jogoscearenses.com.br";
  const DATA_URL = "./data/jogos.json";
  const THEME_KEY = "jogos-cearenses-theme";
  const VISUAL_CONFIG_KEY = "jogos-cearenses-visual-config";

  const DEFAULT_HERO_TITLE = "Índice de /jogos-cearenses/";
  const DEFAULT_HERO_SUBTITLE =
    "Acervo independente e manual de jogos feitos no Ceará.";

  const THEME_DEFAULTS = {
    dark: {
      bg: "#121212",
      accent: "#7ab8ff",
      card: "#1a1a1a",
      text: "#e6e6e6",
    },
    light: {
      bg: "#f7f6f2",
      accent: "#0b57d0",
      card: "#ffffff",
      text: "#161616",
    },
  };

  const DEFAULT_VISUAL_CONFIG = {
    bg: THEME_DEFAULTS.dark.bg,
    accent: THEME_DEFAULTS.dark.accent,
    card: THEME_DEFAULTS.dark.card,
    text: THEME_DEFAULTS.dark.text,
    fontDisplay: '"JetBrains Mono", Consolas, monospace',
    fontBody: '"JetBrains Mono", Consolas, monospace',
    radius: 0,
    rowPad: 10,
    heroTitle: DEFAULT_HERO_TITLE,
    heroSubtitle: DEFAULT_HERO_SUBTITLE,
  };

  let visualConfig = { ...DEFAULT_VISUAL_CONFIG };

  const state = {
    jogos: [],
    atualizadoEm: "",
    sortKey: "titulo",
    sortDir: "asc",
  };

  const els = {
    statJogos: document.getElementById("stat-jogos"),
    statEstudios: document.getElementById("stat-estudios"),
    statCidades: document.getElementById("stat-cidades"),
    catalogTbody: document.getElementById("catalog-tbody"),
    sortButtons: document.querySelectorAll(".sort-btn"),
    errorState: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
    retryBtn: document.getElementById("retry-btn"),
    lastUpdated: document.getElementById("last-updated"),
    themeToggle: document.getElementById("theme-toggle"),
    openTimelineBtn: document.getElementById("open-timeline-btn"),
    timelineModal: document.getElementById("timeline-modal"),
    timelineChart: document.getElementById("timeline-chart"),
    downloadCsvBtn: document.getElementById("download-csv-btn"),
    emailSubmitLink: document.getElementById("email-submit-link"),
    footerEmailLink: document.getElementById("footer-email-link"),

    heroTitle: document.getElementById("hero-title"),
    heroSubtitle: document.getElementById("hero-subtitle"),
    openEditorBtn: document.getElementById("open-editor-btn"),
    closeEditorBtn: document.getElementById("close-editor-btn"),
    visualEditor: document.getElementById("visual-editor"),
    veBg: document.getElementById("ve-bg"),
    veBgHex: document.getElementById("ve-bg-hex"),
    veAccent: document.getElementById("ve-accent"),
    veAccentHex: document.getElementById("ve-accent-hex"),
    veCard: document.getElementById("ve-card"),
    veCardHex: document.getElementById("ve-card-hex"),
    veText: document.getElementById("ve-text"),
    veTextHex: document.getElementById("ve-text-hex"),
    veFontDisplay: document.getElementById("ve-font-display"),
    veFontBody: document.getElementById("ve-font-body"),
    veRadius: document.getElementById("ve-radius"),
    veRadiusVal: document.getElementById("ve-radius-val"),
    veDensity: document.getElementById("ve-density"),
    veDensityVal: document.getElementById("ve-density-val"),
    veHeroTitle: document.getElementById("ve-hero-title"),
    veHeroSubtitle: document.getElementById("ve-hero-subtitle"),
    veCopyBtn: document.getElementById("ve-copy-btn"),
    veResetBtn: document.getElementById("ve-reset-btn"),
  };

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
    return `Atualizado em ${day}/${month}/${year}.`;
  }

  function initEmailLinks() {
    const subject = "Novo jogo - Jogos Cearenses";
    const body = [
      "Olá! Gostaria de sugerir um jogo para o diretório Jogos Cearenses:",
      "",
      "Nome do jogo: ",
      "Estúdio / Dev: ",
      "Cidade (CE): ",
      "Ano: ",
      "Status (Lançado / Em desenvolvimento / Demo / Game Jam): ",
      "Plataformas: ",
    ].join("\n");

    const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    if (els.emailSubmitLink) els.emailSubmitLink.href = mailtoHref;
    if (els.footerEmailLink) els.footerEmailLink.href = mailtoHref;
  }

  function updateStats(jogos) {
    const estudios = new Set(jogos.map((j) => normalizeText(j.estudio)).filter(Boolean));
    const cidades = new Set(jogos.map((j) => normalizeText(j.cidade)).filter(Boolean));

    els.statJogos.textContent = String(jogos.length);
    els.statEstudios.textContent = String(estudios.size);
    els.statCidades.textContent = String(cidades.size);
  }

  const STORE_LABELS = {
    steam: "Steam",
    itch: "Itch.io",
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

  function downloadCsv() {
    const headers = ["Jogo", "Estúdio", "Cidade", "Ano", "Status", "Plataformas", "Lojas", "Links"];
    const rows = getSortedGames().map((jogo) => [
      jogo.titulo || "",
      jogo.estudio || "",
      jogo.cidade || "",
      jogo.ano ? String(jogo.ano) : "",
      jogo.status || "",
      (jogo.plataformas || []).join(", "),
      getStoresText(jogo.links),
      getLinksList(jogo.links).join(" | "),
    ]);

    const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
    const csvContent = "\uFEFF" + csvLines.join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jogos-cearenses.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function getSortedGames() {
    const { sortKey, sortDir } = state;
    const multiplier = sortDir === "asc" ? 1 : -1;

    return [...state.jogos].sort((a, b) => {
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

    const selectGame = (jogo, bubbleEl) => {
      allBubbles.forEach((b) => b.classList.toggle("is-selected", b === bubbleEl));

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
      meta1.textContent = [jogo.estudio, jogo.cidade, jogo.ano, jogo.status]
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
        .sort((a, b) => String(a.titulo || "").localeCompare(String(b.titulo || ""), "pt-BR"));

      const group = document.createElement("div");
      group.className = "tl-year-group";
      yearGroupEls.set(year, group);

      const bubbles = document.createElement("div");
      bubbles.className = "tl-bubbles";

      jogosDoAno.forEach((jogo) => {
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
        ttMeta.textContent = [jogo.estudio, year].filter(Boolean).join(" · ");

        tooltip.append(ttTitle, ttMeta);
        bubble.append(media, tooltip);

        bubble.addEventListener("click", () => {
          if (didDrag) return;
          selectGame(jogo, bubble);
        });

        allBubbles.push(bubble);
        bubbles.appendChild(bubble);
      });

      const marker = document.createElement("div");
      marker.className = "tl-year-marker";

      const dot = document.createElement("span");
      dot.className = "tl-dot";
      dot.setAttribute("aria-hidden", "true");

      const yearLabel = document.createElement("span");
      yearLabel.className = "tl-year-label";
      yearLabel.textContent = year;

      marker.append(dot, yearLabel);
      group.append(bubbles, marker);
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

  function createTableRow(jogo) {
    const tr = document.createElement("tr");

    // Capa
    const tdCapa = document.createElement("td");
    tdCapa.className = "col-cover";
    tdCapa.appendChild(buildCoverThumb(jogo));

    // Jogo (texto simples)
    const tdJogo = document.createElement("td");
    const wrap = document.createElement("span");
    wrap.className = "game-name-cell";

    const marker = document.createElement("span");
    marker.className = "row-marker";
    marker.setAttribute("aria-hidden", "true");
    marker.textContent = "▸";
    wrap.appendChild(marker);

    const span = document.createElement("span");
    span.className = "game-name-plain";
    span.textContent = jogo.titulo || "Sem título";
    wrap.appendChild(span);
    tdJogo.appendChild(wrap);

    // Estúdio
    const tdEstudio = document.createElement("td");
    tdEstudio.textContent = jogo.estudio || "—";

    // Cidade
    const tdCidade = document.createElement("td");
    tdCidade.className = "cell-muted";
    tdCidade.textContent = jogo.cidade || "—";

    // Ano
    const tdAno = document.createElement("td");
    tdAno.className = "col-num cell-muted";
    tdAno.textContent = jogo.ano ? String(jogo.ano) : "—";

    // Status
    const tdStatus = document.createElement("td");
    tdStatus.className = "cell-status";
    tdStatus.textContent = jogo.status || "—";

    // Plataformas
    const tdPlat = document.createElement("td");
    tdPlat.className = "cell-muted";
    tdPlat.textContent = (jogo.plataformas || []).join(", ") || "—";

    // Lojas (texto simples)
    const tdLojas = document.createElement("td");
    tdLojas.className = "cell-muted";
    tdLojas.textContent = getStoresText(jogo.links) || "—";

    // Links (URLs em texto simples, não clicáveis)
    const tdLinks = document.createElement("td");
    tdLinks.className = "cell-links";
    const urls = getLinksList(jogo.links);
    if (urls.length > 0) {
      urls.forEach((url) => {
        const span = document.createElement("span");
        span.className = "plain-url";
        span.textContent = url;
        tdLinks.appendChild(span);
      });
    } else {
      tdLinks.textContent = "—";
    }

    tr.append(tdCapa, tdJogo, tdEstudio, tdCidade, tdAno, tdStatus, tdPlat, tdLojas, tdLinks);
    return tr;
  }

  function renderCatalog() {
    updateSortHeaders();
    const sorted = getSortedGames();
    els.catalogTbody.innerHTML = "";

    const fragment = document.createDocumentFragment();
    sorted.forEach((jogo) => fragment.appendChild(createTableRow(jogo)));
    els.catalogTbody.appendChild(fragment);
  }

  function applyVisualConfig(config) {
    const root = document.documentElement.style;
    root.setProperty("--bg", config.bg);
    root.setProperty("--accent", config.accent);
    root.setProperty("--surface", config.card);
    root.setProperty("--text", config.text);
    root.setProperty("--font-display", config.fontDisplay);
    root.setProperty("--font-body", config.fontBody);
    root.setProperty("--radius", `${config.radius}px`);
    root.setProperty("--row-pad", `${config.rowPad}px`);

    els.heroTitle.textContent = config.heroTitle || DEFAULT_HERO_TITLE;
    els.heroSubtitle.textContent = config.heroSubtitle || DEFAULT_HERO_SUBTITLE;
  }

  function syncVisualEditorInputs(config) {
    els.veBg.value = config.bg;
    els.veBgHex.textContent = config.bg.toUpperCase();
    els.veAccent.value = config.accent;
    els.veAccentHex.textContent = config.accent.toUpperCase();
    els.veCard.value = config.card;
    els.veCardHex.textContent = config.card.toUpperCase();
    els.veText.value = config.text;
    els.veTextHex.textContent = config.text.toUpperCase();

    els.veFontDisplay.value = config.fontDisplay;
    els.veFontBody.value = config.fontBody;

    els.veRadius.value = String(config.radius);
    els.veRadiusVal.textContent = `${config.radius}px`;
    els.veDensity.value = String(config.rowPad);
    els.veDensityVal.textContent = `${config.rowPad}px`;

    els.veHeroTitle.value = config.heroTitle;
    els.veHeroSubtitle.value = config.heroSubtitle;
  }

  function saveVisualConfig() {
    localStorage.setItem(VISUAL_CONFIG_KEY, JSON.stringify(visualConfig));
  }

  function loadVisualConfig() {
    const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
    const baseColors = THEME_DEFAULTS[currentTheme] || THEME_DEFAULTS.dark;
    const defaults = { ...DEFAULT_VISUAL_CONFIG, ...baseColors };

    try {
      const raw = localStorage.getItem(VISUAL_CONFIG_KEY);
      if (raw) {
        visualConfig = { ...defaults, ...JSON.parse(raw) };
        applyVisualConfig(visualConfig);
        syncVisualEditorInputs(visualConfig);
        return;
      }
    } catch {
      // Ignore invalid JSON
    }

    visualConfig = { ...defaults };
    syncVisualEditorInputs(visualConfig);
  }

  function resetVisualConfig() {
    localStorage.removeItem(VISUAL_CONFIG_KEY);
    const root = document.documentElement.style;
    [
      "--bg",
      "--accent",
      "--surface",
      "--text",
      "--font-display",
      "--font-body",
      "--radius",
      "--row-pad",
    ].forEach((prop) => root.removeProperty(prop));

    const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
    const baseColors = THEME_DEFAULTS[currentTheme] || THEME_DEFAULTS.dark;
    visualConfig = { ...DEFAULT_VISUAL_CONFIG, ...baseColors };

    els.heroTitle.textContent = DEFAULT_HERO_TITLE;
    els.heroSubtitle.textContent = DEFAULT_HERO_SUBTITLE;
    syncVisualEditorInputs(visualConfig);
  }

  function toggleVisualEditor(forceOpen) {
    const shouldOpen =
      typeof forceOpen === "boolean" ? forceOpen : els.visualEditor.hidden;
    els.visualEditor.hidden = !shouldOpen;
    els.openEditorBtn.setAttribute("aria-expanded", String(shouldOpen));
  }

  function updateThemeToggleLabel(theme) {
    els.themeToggle.textContent = theme === "dark" ? "[tema claro]" : "[tema escuro]";
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const theme = saved === "light" || saved === "dark" ? saved : "dark";
    document.documentElement.setAttribute("data-theme", theme);
    updateThemeToggleLabel(theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    updateThemeToggleLabel(next);

    if (!localStorage.getItem(VISUAL_CONFIG_KEY)) {
      visualConfig = { ...visualConfig, ...THEME_DEFAULTS[next] };
      syncVisualEditorInputs(visualConfig);
    }
  }

  async function loadCatalog() {
    els.errorState.hidden = true;

    try {
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      state.jogos = Array.isArray(data.jogos) ? data.jogos : [];
      state.atualizadoEm = data.atualizado_em || "";

      updateStats(state.jogos);
      els.lastUpdated.textContent = formatDateBR(state.atualizadoEm);
      renderCatalog();
    } catch (error) {
      els.catalogTbody.innerHTML = "";
      els.errorMessage.textContent =
        "Não foi possível ler data/jogos.json. Rode um servidor local simples (ex.: python -m http.server 8000).";
      els.errorState.hidden = false;
      console.error(error);
    }
  }

  function bindEvents() {
    els.themeToggle.addEventListener("click", toggleTheme);
    els.openTimelineBtn.addEventListener("click", openTimelineModal);
    els.downloadCsvBtn.addEventListener("click", downloadCsv);
    els.retryBtn.addEventListener("click", loadCatalog);

    els.timelineModal.addEventListener("click", (event) => {
      if (event.target === els.timelineModal || event.target.closest("[data-close-timeline]")) {
        closeTimelineModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !els.timelineModal.hidden) {
        closeTimelineModal();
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

    els.openEditorBtn.addEventListener("click", () => toggleVisualEditor());
    els.closeEditorBtn.addEventListener("click", () => toggleVisualEditor(false));

    const updateVisual = (patch) => {
      visualConfig = { ...visualConfig, ...patch };
      applyVisualConfig(visualConfig);
      syncVisualEditorInputs(visualConfig);
      saveVisualConfig();
    };

    els.veBg.addEventListener("input", (e) => updateVisual({ bg: e.target.value }));
    els.veAccent.addEventListener("input", (e) => updateVisual({ accent: e.target.value }));
    els.veCard.addEventListener("input", (e) => updateVisual({ card: e.target.value }));
    els.veText.addEventListener("input", (e) => updateVisual({ text: e.target.value }));
    els.veFontDisplay.addEventListener("change", (e) => updateVisual({ fontDisplay: e.target.value }));
    els.veFontBody.addEventListener("change", (e) => updateVisual({ fontBody: e.target.value }));
    els.veRadius.addEventListener("input", (e) => updateVisual({ radius: Number(e.target.value) }));
    els.veDensity.addEventListener("input", (e) => updateVisual({ rowPad: Number(e.target.value) }));
    els.veHeroTitle.addEventListener("input", (e) => updateVisual({ heroTitle: e.target.value }));
    els.veHeroSubtitle.addEventListener("input", (e) => updateVisual({ heroSubtitle: e.target.value }));

    els.veResetBtn.addEventListener("click", resetVisualConfig);

    els.veCopyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(visualConfig, null, 2));
        const original = els.veCopyBtn.textContent;
        els.veCopyBtn.textContent = "Configuração copiada!";
        setTimeout(() => {
          els.veCopyBtn.textContent = original;
        }, 1800);
      } catch {
        els.veCopyBtn.textContent = "Erro ao copiar";
        setTimeout(() => {
          els.veCopyBtn.textContent = "Copiar configuração (JSON)";
        }, 1800);
      }
    });
  }

  initTheme();
  initEmailLinks();
  loadVisualConfig();
  bindEvents();
  loadCatalog();
})();
