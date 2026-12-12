(() => {
  const DATA_URL = "./data/jogos.json";

  const STORE_LABELS = {
    steam: "Steam",
    itch: "Itch.io",
    site: "Site",
    instagram: "Instagram",
  };

  const PT_MONTHS = {
    jan: 1,
    fev: 2,
    feb: 2,
    mar: 3,
    abr: 4,
    apr: 4,
    mai: 5,
    may: 5,
    jun: 6,
    jul: 7,
    ago: 8,
    aug: 8,
    set: 9,
    sep: 9,
    out: 10,
    oct: 10,
    nov: 11,
    dez: 12,
    dec: 12,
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

  const els = {
    replayBtn: document.getElementById("replay-btn"),
    statJogos: document.getElementById("tl-stat-jogos"),
    statAnos: document.getElementById("tl-stat-anos"),
    timelineChart: document.getElementById("timeline-chart"),
    errorState: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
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
  };

  let jogos = [];
  let selectedYear = null;
  let trackEl = null;
  let scrollWrapEl = null;
  let totalAnimDurationMs = 3000;
  let autoScrollRafId = null;

  function normalizeText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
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

  function getStoresText(links) {
    if (!links || typeof links !== "object") return "";
    return Object.entries(links)
      .filter(([, url]) => Boolean(url && String(url).trim()))
      .map(([key]) => STORE_LABELS[key] || key)
      .join(", ");
  }

  function parseMonthDay(dataLancamento) {
    if (!dataLancamento) return null;
    const text = normalizeText(dataLancamento);

    // 1) "29 nov. 2026" or "15 de janeiro de 2026"
    const ptMatch = text.match(/\b(\d{1,2})\s*(?:de\s*)?(jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[a-z.]*\b/);
    if (ptMatch) {
      return { day: Number(ptMatch[1]) || 1, month: PT_MONTHS[ptMatch[2]] || 12 };
    }

    // 2) "Feb 01, 2026" or "Apr 06, 2026"
    const enMatch = text.match(/\b(jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[a-z.]*\s+(\d{1,2})(?:,\s*\d{4})?\b/);
    if (enMatch) {
      return { day: Number(enMatch[2]) || 1, month: PT_MONTHS[enMatch[1]] || 12 };
    }

    // 3) "09/01/1991" (DD/MM/YYYY)
    const brMatch = text.match(/\b(\d{1,2})\/(\d{1,2})\/\d{4}\b/);
    if (brMatch) {
      const day = Number(brMatch[1]);
      const month = Number(brMatch[2]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return { day, month };
      }
    }

    // 4) "2026-02-01" (YYYY-MM-DD)
    const isoMatch = text.match(/\b\d{4}-(\d{2})-(\d{2})\b/);
    if (isoMatch) {
      const month = Number(isoMatch[1]);
      const day = Number(isoMatch[2]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return { day, month };
      }
    }

    return null;
  }

  function getExactDayKey(dataLancamento) {
    const parsed = parseMonthDay(dataLancamento);
    if (!parsed) return null;
    const day = String(parsed.day).padStart(2, "0");
    const month = String(parsed.month).padStart(2, "0");
    return `${month}-${day}`;
  }

  function getDateSortKey(dataLancamento) {
    if (!dataLancamento) return Number.POSITIVE_INFINITY;
    const parsed = parseMonthDay(dataLancamento);
    if (parsed) {
      return parsed.month * 100 + parsed.day;
    }

    const text = normalizeText(dataLancamento);
    const monthOnlyMatch = text.match(/\b(jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[a-z.]*\b/);
    if (monthOnlyMatch) {
      return (PT_MONTHS[monthOnlyMatch[1]] || 12) * 100 + 32;
    }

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

  function stopAutoScroll() {
    if (autoScrollRafId !== null) {
      cancelAnimationFrame(autoScrollRafId);
      autoScrollRafId = null;
    }
  }

  function startAutoScroll() {
    stopAutoScroll();
    if (!scrollWrapEl) return;

    scrollWrapEl.scrollLeft = 0;
    const startTime = performance.now();
    const duration = Math.max(1200, totalAnimDurationMs);

    const step = (now) => {
      if (!scrollWrapEl) {
        autoScrollRafId = null;
        return;
      }
      const maxScroll = scrollWrapEl.scrollWidth - scrollWrapEl.clientWidth;
      if (maxScroll <= 0) {
        autoScrollRafId = null;
        return;
      }

      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Smooth slight ease-in-out while keeping pace with the growing line
      const eased =
        progress < 0.1
          ? (progress / 0.1) * 0.08
          : progress > 0.9
          ? 0.92 + ((progress - 0.9) / 0.1) * 0.08
          : 0.08 + ((progress - 0.1) / 0.8) * 0.84;

      scrollWrapEl.scrollLeft = maxScroll * eased;

      if (progress < 1) {
        autoScrollRafId = requestAnimationFrame(step);
      } else {
        autoScrollRafId = null;
      }
    };

    autoScrollRafId = requestAnimationFrame(step);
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

  function openDetailModal(jogo) {
    els.detailCover.innerHTML = "";
    els.detailCover.appendChild(buildDetailCover(jogo));

    els.detailStatus.textContent = jogo.status || "Sem status";
    const inlineParts = [
      jogo.cidade ? `${jogo.cidade}, CE` : "",
      getReleaseLabel(jogo),
    ].filter(Boolean);
    els.detailMetaInline.textContent = inlineParts.join(" · ");

    els.detailTitle.textContent = jogo.titulo || "Sem título";
    els.detailStudio.textContent = jogo.estudio ? `Por ${jogo.estudio}` : "";

    if (jogo.sinopse && String(jogo.sinopse).trim()) {
      els.detailSynopsis.textContent = jogo.sinopse.trim();
      els.detailSynopsis.hidden = false;
    } else {
      els.detailSynopsis.textContent = "";
      els.detailSynopsis.hidden = true;
    }

    els.detailGenres.textContent = (jogo.generos || []).join(", ") || "—";
    els.detailPlatforms.textContent = (jogo.plataformas || []).join(", ") || "—";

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

    setOptionalField(els.detailContextWrap, els.detailContext, jogo.contexto);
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

    els.detailModal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = els.detailModal.querySelector("[data-close-detail]");
    if (closeBtn) closeBtn.focus();
  }

  function closeDetailModal() {
    els.detailModal.hidden = true;
    document.body.style.overflow = "";
  }

  function skipEntranceAnimation() {
    stopAutoScroll();
    if (trackEl) {
      trackEl.classList.remove("is-animating");
    }
  }

  function playEntranceAnimation() {
    if (!trackEl) return;
    stopAutoScroll();
    trackEl.classList.remove("is-animating");
    // Force reflow so the CSS animation restarts cleanly
    void trackEl.offsetWidth;
    trackEl.classList.add("is-animating");
    startAutoScroll();
  }

  function hasRealReleaseDate(jogo) {
    const raw = jogo && jogo.data_lancamento ? String(jogo.data_lancamento).trim() : "";
    if (!raw) return false;
    const norm = normalizeText(raw);
    if (
      norm === "em breve" ||
      norm === "por anunciar" ||
      norm === "a anunciar" ||
      norm === "tba" ||
      norm === "tbd"
    ) {
      return false;
    }
    return /\b(19|20)\d{2}\b/.test(raw);
  }

  function renderTimeline(animate = false) {
    const datedJogos = jogos.filter(hasRealReleaseDate);
    const byYear = new Map();
    datedJogos.forEach((jogo) => {
      const yearMatch = String(jogo.data_lancamento || "").match(/\b((?:19|20)\d{2})\b/);
      const year = yearMatch ? yearMatch[1] : jogo.ano ? String(jogo.ano) : "Sem ano";
      if (!byYear.has(year)) byYear.set(year, []);
      byYear.get(year).push(jogo);
    });

    const allYears = Array.from(byYear.keys()).sort((a, b) => {
      const numA = Number(a);
      const numB = Number(b);
      if (Number.isFinite(numA) && Number.isFinite(numB)) return numA - numB;
      return a.localeCompare(b, "pt-BR");
    });

    const visibleYears =
      selectedYear && byYear.has(selectedYear) ? [selectedYear] : allYears;

    const visibleJogosCount = visibleYears.reduce(
      (sum, y) => sum + byYear.get(y).length,
      0
    );

    els.statJogos.textContent = String(visibleJogosCount);
    els.statAnos.textContent = String(visibleYears.length);

    els.timelineChart.innerHTML = "";
    if (allYears.length === 0) return;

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
    scrollWrap.className = "tl-axis-scroll tl-axis-scroll-full";
    scrollWrapEl = scrollWrap;

    const track = document.createElement("div");
    track.className = "tl-track";
    trackEl = track;

    const allBubbles = [];
    const yearGroupEls = new Map();
    let didDrag = false;
    let nodeIndex = 0;

    const selectGame = (jogo, bubbleEl, nodeEl) => {
      allBubbles.forEach(({ bubble, node }) => {
        const active = bubble === bubbleEl;
        bubble.classList.toggle("is-selected", active);
        node.classList.toggle("is-selected", active);
      });
      openDetailModal(jogo);
    };

    const toggleYearFilter = (year) => {
      stopAutoScroll();
      selectedYear = selectedYear === year ? null : year;
      renderTimeline(false);
    };

    // Botão [todos]
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = selectedYear === null ? "tl-jump-btn is-active" : "tl-jump-btn";
    allBtn.textContent = "[todos]";
    allBtn.setAttribute("aria-pressed", String(selectedYear === null));
    allBtn.addEventListener("click", () => {
      if (selectedYear !== null) {
        stopAutoScroll();
        selectedYear = null;
        renderTimeline(false);
      }
    });
    yearJumps.appendChild(allBtn);

    allYears.forEach((year) => {
      const jumpBtn = document.createElement("button");
      jumpBtn.type = "button";
      const isActive = selectedYear === year;
      jumpBtn.className = isActive ? "tl-jump-btn is-active" : "tl-jump-btn";
      jumpBtn.textContent = year;
      jumpBtn.setAttribute("aria-pressed", String(isActive));
      jumpBtn.addEventListener("click", () => toggleYearFilter(year));
      yearJumps.appendChild(jumpBtn);
    });

    visibleYears.forEach((year) => {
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
      const STEP_MS = 140;
      const START_DELAY_MS = 180;
      group.style.setProperty("--year-delay", `${START_DELAY_MS + nodeIndex * STEP_MS}ms`);
      yearGroupEls.set(year, group);

      const laneAbove = document.createElement("div");
      laneAbove.className = "tl-lane-above";

      const laneBelow = document.createElement("div");
      laneBelow.className = "tl-lane-below";

      const isInDev = (jogo) => normalizeText(jogo.status) === "em desenvolvimento";

      const buildSlots = (list) => {
        const slots = [];
        const daySlotMap = new Map();
        list.forEach((jogo) => {
          const dayKey = getExactDayKey(jogo.data_lancamento);
          if (dayKey) {
            if (!daySlotMap.has(dayKey)) {
              const bucket = [];
              daySlotMap.set(dayKey, bucket);
              slots.push(bucket);
            }
            daySlotMap.get(dayKey).push(jogo);
          } else {
            slots.push([jogo]);
          }
        });
        return slots;
      };

      const renderSlotNode = (slotJogos, isBelow) => {
        const node = document.createElement("div");
        node.className = isBelow ? "tl-bubble-node tl-node-below" : "tl-bubble-node";
        node.style.setProperty("--node-delay", `${START_DELAY_MS + nodeIndex * STEP_MS}ms`);
        nodeIndex += 1;

        const stack = document.createElement("div");
        stack.className =
          slotJogos.length > 3 ? "tl-bubble-stack is-grid" : "tl-bubble-stack";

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

        if (isBelow) {
          node.append(stemDot, stem, stack);
        } else {
          node.append(stack, stem, stemDot);
        }
        return node;
      };

      const aboveSlots = buildSlots(jogosDoAno.filter((j) => !isInDev(j)));
      const belowSlots = buildSlots(jogosDoAno.filter((j) => isInDev(j)));

      aboveSlots.forEach((slot) => laneAbove.appendChild(renderSlotNode(slot, false)));
      belowSlots.forEach((slot) => laneBelow.appendChild(renderSlotNode(slot, true)));

      const yearDivider = document.createElement("div");
      yearDivider.className = "tl-year-divider";
      const yearLabel = document.createElement("button");
      yearLabel.type = "button";
      yearLabel.className = "tl-year-label";
      yearLabel.textContent = year;
      yearLabel.title = selectedYear === year ? "Mostrar todos os anos" : `Filtrar por ${year}`;
      yearLabel.addEventListener("click", () => {
        if (didDrag) return;
        toggleYearFilter(year);
      });
      yearDivider.appendChild(yearLabel);

      const yearLanes = document.createElement("div");
      yearLanes.className = "tl-year-lanes";
      yearLanes.append(laneAbove, laneBelow);

      group.append(yearDivider, yearLanes);
      track.appendChild(group);
    });

    totalAnimDurationMs = Math.max(1800, 180 + nodeIndex * 140 + 400);
    track.style.setProperty("--line-duration", `${totalAnimDurationMs}ms`);

    scrollWrap.addEventListener(
      "wheel",
      (event) => {
        stopAutoScroll();
        event.preventDefault();
        const delta = event.deltaY < 0 ? 0.15 : -0.15;
        setZoom(zoom + delta);
      },
      { passive: false }
    );

    scrollWrap.addEventListener("touchstart", stopAutoScroll, { passive: true });

    let isDragging = false;
    let startX = 0;
    let startScrollLeft = 0;

    scrollWrap.addEventListener("mousedown", (event) => {
      stopAutoScroll();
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

    scrollWrap.addEventListener("dblclick", skipEntranceAnimation);

    scrollWrap.appendChild(track);
    els.timelineChart.append(toolbar, scrollWrap);
    if (animate) {
      playEntranceAnimation();
    }
  }

  async function loadData() {
    els.errorState.hidden = true;
    try {
      const data = await fetchJsonWithRetry(DATA_URL, 3);
      jogos = Array.isArray(data.jogos) ? data.jogos : [];
      renderTimeline(true);
    } catch (error) {
      els.errorMessage.textContent =
        "Não foi possível ler data/jogos.json. Rode um servidor local simples (ex.: python -m http.server 8000).";
      els.errorState.hidden = false;
      console.error(error);
    }
  }

  els.replayBtn.addEventListener("click", playEntranceAnimation);

  els.detailModal.addEventListener("click", (event) => {
    if (event.target === els.detailModal || event.target.closest("[data-close-detail]")) {
      closeDetailModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !els.detailModal.hidden) {
      closeDetailModal();
    }
  });

  loadData();
})();
