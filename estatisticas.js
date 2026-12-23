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
      .flatMap((item) => String(item || "").split(/[,;](?![^(]*\))/))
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

  let allJogosRef = [];
  function filterJogosByParam(param, label) {
    const target = normKey(label);
    return allJogosRef.filter((j) => {
      if (param === "genero") return splitList(j.generos).some((g) => normKey(g) === target);
      if (param === "contexto") return splitList(j.contexto).some((c) => normKey(c) === target);
      if (param === "plataforma") return splitList(j.plataformas).some((p) => normKey(p) === target);
      if (param === "cidade") return normKey(j.cidade) === target;
      if (param === "dev" || param === "estudio") return splitList(j.estudio).some((d) => normKey(d) === target);
      if (param === "status") return normKey(j.status || "Sem status") === target;
      if (param === "engine") return normKey(j.engine) === target;
      if (param === "loja") {
        const l = j.links || {};
        if (target === "steam") return Boolean(l.steam);
        if (target === "itch.io") return Boolean(l.itch);
        if (target === "google play") return Boolean(l.google_play);
        if (target === "site") return Boolean(l.site);
      }
      return false;
    });
  }

  function openStListModal(param, label) {
    const modal = document.getElementById("st-list-modal");
    const titleEl = document.getElementById("st-list-title");
    const subEl = document.getElementById("st-list-subtitle");
    const bodyEl = document.getElementById("st-list-body");
    if (!modal || !titleEl || !bodyEl) return;
    const list = filterJogosByParam(param, label);
    titleEl.textContent = `${label} (${list.length})`;
    if (subEl) {
      subEl.innerHTML = `<a href="${link(param, label)}">[abrir filtrado no catálogo →]</a>`;
    }
    bodyEl.innerHTML = "";
    list.forEach((j) => {
      const a = document.createElement("a");
      a.href = `./index.html?jogo=${encodeURIComponent(j.id || "")}`;
      a.className = "studio-game-item";
      a.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:0.5rem 0.7rem;border:1px solid var(--border);border-radius:8px;background:var(--surface);text-decoration:none;color:var(--text);margin-bottom:0.4rem;";
      a.innerHTML = `<span><strong>${j.titulo || "Sem título"}</strong> <small style="opacity:0.75;">· ${j.estudio || "—"}</small></span><small style="opacity:0.75;">${j.ano || ""}</small>`;
      bodyEl.appendChild(a);
    });
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    if (!modal.dataset.wired) {
      modal.dataset.wired = "1";
      modal.addEventListener("click", (e) => {
        if (e.target === modal || e.target.closest("[data-close-st-list]")) {
          modal.hidden = true;
          document.body.style.overflow = "";
        }
      });
    }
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
      if (param) {
        lbl.href = link(param, label);
        lbl.addEventListener("click", (e) => {
          e.preventDefault();
          openStListModal(param, label);
        });
      }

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
      col.href = `#bloco-timeline`;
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

  const CE_OUTLINE_PATH =
    "M102.3,20.7L96.0,20.0L85.9,23.2L73.2,23.4L47.6,27.3L34.9,26.3L31.1,28.9L34.9,32.6L35.7,38.8L31.1,48.3L24.2,61.1L31.0,63.8L32.6,71.8L27.8,77.0L30.2,86.2L37.3,88.4L36.9,102.2L38.1,107.6L41.6,111.3L44.8,119.1L47.9,123.5L47.8,123.6L46.3,134.3L44.1,137.6L42.0,145.1L37.3,153.1L42.1,160.0L37.8,170.9L36.6,175.4L46.2,186.9L49.3,192.0L60.6,198.1L60.0,218.1L60.5,222.2L62.2,233.4L62.0,242.7L64.7,258.3L62.3,263.8L65.9,268.3L66.3,277.2L71.8,286.0L71.0,298.0L75.0,305.5L76.9,311.2L94.4,315.4L102.4,320.7L98.3,330.7L95.7,341.4L92.2,351.4L90.9,359.5L97.7,363.1L104.3,360.3L112.0,359.4L118.3,363.5L137.3,361.0L138.3,361.1L149.5,360.1L160.1,367.8L164.1,371.9L170.5,370.9L171.5,378.5L175.6,381.2L177.3,382.1L185.0,385.5L194.0,389.5L197.3,393.5L198.0,400.0L203.6,396.6L207.5,399.1L207.8,399.0L212.8,391.9L226.1,382.7L226.3,382.3L228.7,379.0L238.7,360.7L238.3,354.5L233.4,352.1L231.6,349.3L229.7,339.1L229.4,339.0L222.6,335.1L222.5,328.8L229.5,324.0L233.9,319.2L231.0,317.3L229.5,313.4L231.2,307.5L234.4,300.1L234.1,300.4L239.5,292.0L237.7,287.1L237.1,282.4L240.9,277.1L244.9,269.5L249.5,264.6L254.4,266.2L259.3,265.3L260.9,261.1L267.6,255.7L267.9,254.7L275.4,241.9L273.6,235.7L277.7,232.0L287.2,222.8L293.8,209.0L295.8,207.5L295.9,203.2L295.7,201.6L304.0,189.1L306.8,179.6L319.7,176.6L321.3,176.2L328.0,174.5L335.8,172.5L330.3,162.6L314.2,158.4L309.5,156.4L297.1,142.0L291.4,138.7L268.8,117.6L263.1,110.5L249.8,96.7L245.1,88.0L235.8,87.1L231.0,86.1L219.4,76.0L210.1,69.8L200.1,65.4L192.6,59.3L185.7,51.3L176.6,48.6L163.8,40.7L151.0,34.5L134.4,24.7L116.2,20.6L102.3,20.7Z";

  const CE_CITIES = {
    fortaleza: [-3.7172, -38.5434, "Grande Fortaleza"],
    caucaia: [-3.7361, -38.6531, "Grande Fortaleza"],
    maracanau: [-3.8767, -38.6253, "Grande Fortaleza"],
    eusebio: [-3.8903, -38.4508, "Grande Fortaleza"],
    aquiraz: [-3.9014, -38.3911, "Grande Fortaleza"],
    maranguape: [-3.8908, -38.6856, "Grande Fortaleza"],
    pacatuba: [-3.9817, -38.6203, "Grande Fortaleza"],
    pacajus: [-4.1725, -38.4606, "Grande Fortaleza"],
    horizonte: [-4.0997, -38.4956, "Grande Fortaleza"],
    "sao goncalo do amarante": [-3.6056, -38.9694, "Grande Fortaleza"],
    itapipoca: [-3.4944, -39.5786, "Litoral Oeste / Vale do Curu"],
    acarau: [-2.8856, -40.1200, "Litoral Norte"],
    camocim: [-2.9022, -40.8411, "Litoral Norte"],
    sobral: [-3.6861, -40.3497, "Sertão de Sobral"],
    reriutaba: [-4.1419, -40.5819, "Sertão de Sobral"],
    tiangua: [-3.7322, -40.9919, "Serra da Ibiapaba"],
    ubajara: [-3.8544, -40.9211, "Serra da Ibiapaba"],
    caninde: [-4.3589, -39.3117, "Sertão de Canindé"],
    baturite: [-4.3289, -38.8847, "Maciço de Baturité"],
    redencao: [-4.2256, -38.7306, "Maciço de Baturité"],
    aracati: [-4.5617, -37.7697, "Litoral Leste"],
    jaguaruana: [-4.8339, -37.7811, "Vale do Jaguaribe"],
    russas: [-4.9403, -37.9758, "Vale do Jaguaribe"],
    "limoeiro do norte": [-5.1456, -38.0981, "Vale do Jaguaribe"],
    "morada nova": [-5.1069, -38.3728, "Vale do Jaguaribe"],
    quixada: [-4.9714, -39.0153, "Sertão Central"],
    quixeramobim: [-5.1992, -39.2928, "Sertão Central"],
    crateus: [-5.1783, -40.6775, "Sertão dos Crateús"],
    taua: [-6.0031, -40.2928, "Sertão dos Inhamuns"],
    iguatu: [-6.3594, -39.2986, "Centro-Sul"],
    ico: [-6.4008, -38.8622, "Centro-Sul"],
    "juazeiro do norte": [-7.2131, -39.3153, "Cariri"],
    crato: [-7.2342, -39.4094, "Cariri"],
    barbalha: [-7.3111, -39.3042, "Cariri"],
    "brejo santo": [-7.4931, -38.9853, "Cariri"],
  };

  function projectCe(lat, lon) {
    const minLon = -41.4144;
    const maxLat = -2.8034;
    const scale = 75.185;
    const offX = 24.23;
    const offY = 20.0;
    const cosLat = 0.99568;
    const x = offX + (lon - minLon) * cosLat * scale;
    const y = offY + (maxLat - lat) * scale;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  }

  function renderCearaMap(jogos) {
    const mapEl = document.getElementById("ch-mapa");
    const infoEl = document.getElementById("ch-mapa-info");
    if (!mapEl || !infoEl) return;

    const groups = new Map();
    for (const j of jogos) {
      const cityLabels = splitList(j.cidade);
      const list = cityLabels.length ? cityLabels : ["Não informada"];
      const seen = new Set();
      for (const label of list) {
        const key = normKey(label);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        if (!groups.has(key)) groups.set(key, { key, label, jogos: [] });
        groups.get(key).jogos.push(j);
      }
    }

    const sortedCities = [...groups.values()].sort(
      (a, b) => b.jogos.length - a.jogos.length || a.label.localeCompare(b.label, "pt-BR")
    );

    if (!sortedCities.length) {
      infoEl.innerHTML = `<p class="st-empty">Sem dados de cidades ainda.</p>`;
      return;
    }

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 360 420");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Mapa interativo de jogos digitais por cidade no Ceará");

    const outline = document.createElementNS(svgNS, "path");
    outline.setAttribute("d", CE_OUTLINE_PATH);
    outline.setAttribute("class", "ce-outline");
    svg.appendChild(outline);

    const pinMap = new Map();
    const btnMap = new Map();

    const citiesBar = document.createElement("div");
    citiesBar.className = "st-map-cities";

    const detailBox = document.createElement("div");

    const PIE_COLORS = ["#2563eb", "#0891b2", "#3b82f6", "#ea580c", "#16a34a", "#7c3aed", "#e11d48", "#475569"];
    const totalJogosMap = sortedCities.reduce((s, c) => s + c.jogos.length, 0) || 1;

    const selectCity = (cityObj) => {
      pinMap.forEach((g, k) => g.classList.toggle("is-active", k === cityObj.key));
      btnMap.forEach((b, k) => b.classList.toggle("is-active", k === cityObj.key));

      const coords = CE_CITIES[cityObj.key];
      const regionText = coords ? coords[2] : "Ceará";
      const pct = ((cityObj.jogos.length / totalJogosMap) * 100).toFixed(1).replace(".", ",");

      detailBox.innerHTML = "";
      const head = document.createElement("div");
      head.className = "st-map-head";
      const titleGroup = document.createElement("div");
      titleGroup.style.display = "flex";
      titleGroup.style.alignItems = "center";
      titleGroup.style.gap = "8px";
      titleGroup.style.flexWrap = "wrap";
      const h3 = document.createElement("h3");
      h3.textContent = `${cityObj.label} — ${cityObj.jogos.length} jogo(s) (${pct}%)`;
      const reg = document.createElement("span");
      reg.className = "st-map-region";
      reg.textContent = regionText;
      titleGroup.append(h3, reg);
      const dirLink = document.createElement("a");
      dirLink.href = link("cidade", cityObj.label);
      dirLink.textContent = "[ver jogos no catálogo →]";
      dirLink.style.fontSize = "0.8rem";
      head.append(titleGroup, dirLink);

      // Gráfico donut por cidade
      const pieWrap = document.createElement("div");
      pieWrap.className = "ce-pie-wrap";

      const pieSvg = document.createElementNS(svgNS, "svg");
      pieSvg.setAttribute("viewBox", "0 0 100 100");
      pieSvg.setAttribute("class", "ce-pie-svg");
      pieSvg.setAttribute("role", "img");
      pieSvg.setAttribute("aria-label", "Gráfico de rosca de jogos por cidade");

      const legend = document.createElement("div");
      legend.className = "ce-pie-legend";

      const R_OUT = 44;
      const R_IN = 27;
      let startAngle = -Math.PI / 2;
      sortedCities.forEach((c, idx) => {
        const frac = c.jogos.length / totalJogosMap;
        const angle = frac * Math.PI * 2;
        const endAngle = startAngle + angle;
        const color = PIE_COLORS[idx % PIE_COLORS.length];

        if (sortedCities.length === 1 || frac >= 0.999) {
          const path = document.createElementNS(svgNS, "path");
          path.setAttribute(
            "d",
            `M50,${50 - R_OUT} A${R_OUT},${R_OUT} 0 1,1 49.99,${50 - R_OUT} Z M50,${50 - R_IN} A${R_IN},${R_IN} 0 1,0 49.99,${50 - R_IN} Z`
          );
          path.setAttribute("fill", color);
          path.setAttribute("fill-rule", "evenodd");
          path.setAttribute("class", `ce-pie-slice${c.key === cityObj.key ? " is-active" : ""}`);
          path.addEventListener("click", () => selectCity(c));
          pieSvg.appendChild(path);
        } else {
          const xo1 = 50 + R_OUT * Math.cos(startAngle);
          const yo1 = 50 + R_OUT * Math.sin(startAngle);
          const xo2 = 50 + R_OUT * Math.cos(endAngle);
          const yo2 = 50 + R_OUT * Math.sin(endAngle);
          const xi1 = 50 + R_IN * Math.cos(endAngle);
          const yi1 = 50 + R_IN * Math.sin(endAngle);
          const xi2 = 50 + R_IN * Math.cos(startAngle);
          const yi2 = 50 + R_IN * Math.sin(startAngle);
          const largeArc = angle > Math.PI ? 1 : 0;
          const path = document.createElementNS(svgNS, "path");
          path.setAttribute(
            "d",
            `M${xo1.toFixed(2)},${yo1.toFixed(2)} A${R_OUT},${R_OUT} 0 ${largeArc},1 ${xo2.toFixed(2)},${yo2.toFixed(2)} L${xi1.toFixed(2)},${yi1.toFixed(2)} A${R_IN},${R_IN} 0 ${largeArc},0 ${xi2.toFixed(2)},${yi2.toFixed(2)} Z`
          );
          path.setAttribute("fill", color);
          path.setAttribute("class", `ce-pie-slice${c.key === cityObj.key ? " is-active" : ""}`);
          const t = document.createElementNS(svgNS, "title");
          t.textContent = `${c.label}: ${c.jogos.length} jogo(s) (${(frac * 100).toFixed(1)}%)`;
          path.appendChild(t);
          path.addEventListener("click", () => selectCity(c));
          pieSvg.appendChild(path);
        }
        startAngle = endAngle;

        const item = document.createElement("div");
        item.className = `ce-pie-item${c.key === cityObj.key ? " is-active" : ""}`;
        item.addEventListener("click", () => selectCity(c));

        const row = document.createElement("div");
        row.className = "ce-pie-row";

        const left = document.createElement("span");
        left.className = "ce-pie-left";
        const sw = document.createElement("span");
        sw.className = "ce-pie-swatch";
        sw.style.background = color;
        const nm = document.createElement("span");
        nm.textContent = c.label;
        left.append(sw, nm);

        const val = document.createElement("span");
        val.className = "ce-pie-val";
        val.textContent = `${c.jogos.length} (${(frac * 100).toFixed(1).replace(".", ",")}%)`;

        row.append(left, val);

        const track = document.createElement("div");
        track.className = "ce-pie-bar-track";
        const fill = document.createElement("div");
        fill.className = "ce-pie-bar-fill";
        fill.style.width = `${Math.max(2, frac * 100).toFixed(1)}%`;
        fill.style.background = color;
        track.appendChild(fill);

        item.append(row, track);
        legend.appendChild(item);
      });

      const pctTxt = document.createElementNS(svgNS, "text");
      pctTxt.setAttribute("x", "50");
      pctTxt.setAttribute("y", "49");
      pctTxt.setAttribute("class", "ce-pie-center-pct");
      pctTxt.textContent = `${pct}%`;

      const lblTxt = document.createElementNS(svgNS, "text");
      lblTxt.setAttribute("x", "50");
      lblTxt.setAttribute("y", "58");
      lblTxt.setAttribute("class", "ce-pie-center-lbl");
      lblTxt.textContent = cityObj.label.length > 14 ? `${cityObj.label.slice(0, 13)}…` : cityObj.label;

      pieSvg.append(pctTxt, lblTxt);

      pieWrap.append(pieSvg, legend);
      detailBox.append(head, pieWrap);
    };

    for (const cityObj of sortedCities) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "st-map-city-btn";
      btn.textContent = `${cityObj.label} (${cityObj.jogos.length})`;
      btn.addEventListener("click", () => selectCity(cityObj));
      btnMap.set(cityObj.key, btn);
      citiesBar.appendChild(btn);

      const coords = CE_CITIES[cityObj.key];
      if (!coords) continue;

      const [cx, cy] = projectCe(coords[0], coords[1]);
      const r = Math.min(22, Math.max(7, Math.round(6 + Math.sqrt(cityObj.jogos.length) * 1.5)));

      const g = document.createElementNS(svgNS, "g");
      g.setAttribute("class", "ce-pin-group");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", `${cityObj.label}: ${cityObj.jogos.length} jogo(s)`);

      const title = document.createElementNS(svgNS, "title");
      title.textContent = `${cityObj.label} (${coords[2]}): ${cityObj.jogos.length} jogo(s)`;

      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", cx);
      circle.setAttribute("cy", cy);
      circle.setAttribute("r", r);
      circle.setAttribute("class", "ce-pin");

      const countTxt = document.createElementNS(svgNS, "text");
      countTxt.setAttribute("x", cx);
      countTxt.setAttribute("y", cy);
      countTxt.setAttribute("class", "ce-pin-count");
      countTxt.textContent = String(cityObj.jogos.length);

      const labelTxt = document.createElementNS(svgNS, "text");
      labelTxt.setAttribute("x", cx);
      labelTxt.setAttribute("y", cy + r + 11);
      labelTxt.setAttribute("text-anchor", cx > 260 ? "end" : cx < 100 ? "start" : "middle");
      labelTxt.setAttribute("class", "ce-pin-label");
      labelTxt.textContent = cityObj.label;

      g.append(title, circle, countTxt, labelTxt);
      g.addEventListener("click", () => selectCity(cityObj));
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectCity(cityObj);
        }
      });

      pinMap.set(cityObj.key, g);
      svg.appendChild(g);
    }

    mapEl.innerHTML = "";
    mapEl.appendChild(svg);

    infoEl.innerHTML = "";
    infoEl.append(detailBox);
    selectCity(sortedCities[0]);
  }

  function renderIaOverTime(el, jogos) {
    if (!el) return;
    el.innerHTML = "";
    const byYear = new Map();
    for (const j of jogos) {
      const ia = normKey(j.uso_ia);
      if (!ia || ia === "sem dados" || !j.ano) continue;
      const y = String(j.ano);
      if (!byYear.has(y)) byYear.set(y, { noia: 0, usa: 0 });
      const bucket = byYear.get(y);
      if (ia.includes("noia") || ia.includes("nao")) bucket.noia += 1;
      else if (ia.includes("usa")) bucket.usa += 1;
    }

    const entries = [...byYear.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));
    if (!entries.length) {
      el.innerHTML = `<p class="st-empty">Ainda sem dados preenchidos.</p>`;
      return;
    }

    const legend = document.createElement("div");
    legend.className = "st-ia-legend";
    legend.innerHTML =
      '<span><i class="st-ia-dot st-ia-dot-no"></i> NoIA</span>' +
      '<span><i class="st-ia-dot st-ia-dot-yes"></i> Usa IA</span>';

    const rows = document.createElement("div");
    rows.className = "st-ia-rows";
    const maxVal = Math.max(1, ...entries.flatMap(([, b]) => [b.noia, b.usa]));

    const makeSubrow = (label, val, cls) => {
      const sub = document.createElement("div");
      sub.className = "st-ia-subrow";

      const lbl = document.createElement("span");
      lbl.className = "st-ia-lbl";
      lbl.textContent = label;

      const track = document.createElement("div");
      track.className = "st-ia-track";
      if (val > 0) {
        const bar = document.createElement("div");
        bar.className = `st-ia-hbar ${cls}`;
        bar.style.width = `${Math.max(4, Math.round((val / maxVal) * 100))}%`;
        track.appendChild(bar);
      }

      const num = document.createElement("span");
      num.className = "st-ia-vals";
      num.textContent = String(val);

      sub.append(lbl, track, num);
      return sub;
    };

    for (const [year, b] of entries) {
      const row = document.createElement("div");
      row.className = "st-ia-row";
      row.title = `${year}: Usa IA (${b.usa}) · NoIA (${b.noia})`;

      const yr = document.createElement("span");
      yr.className = "st-ia-year";
      yr.textContent = year;

      const bars = document.createElement("div");
      bars.className = "st-ia-bars";
      bars.append(
        makeSubrow("Usa IA", b.usa, "st-ia-hbar-yes"),
        makeSubrow("NoIA", b.noia, "st-ia-hbar-no")
      );

      row.append(yr, bars);
      rows.appendChild(row);
    }

    el.append(legend, rows);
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
      allJogosRef = jogos;

      if (data.atualizado_em) {
        const [y, m, d] = String(data.atualizado_em).split("-");
        document.getElementById("st-updated").textContent = `Última atualização: ${d}/${m}/${y}`;
      }

      const devs = count(jogos, (j) => splitList(j.estudio));
      const cidades = count(jogos, (j) => {
        const list = splitList(j.cidade);
        return list.length ? list : ["Não informada"];
      });
      const anos = count(jogos, (j) => (j.ano ? [String(j.ano)] : [])).sort((a, b) => Number(a[0]) - Number(b[0]));
      const comLoja = jogos.filter((j) => Object.values(j.links || {}).some(Boolean)).length;

      const kpis = document.getElementById("st-kpis");
      kpi(kpis, jogos.length, "jogos no acervo");
      kpi(kpis, devs.length, "desenvolvedores");
      kpi(kpis, cidades.length, "cidades");
      kpi(kpis, anos.length ? `${anos[0][0]}–${anos[anos.length - 1][0]}` : "—", "período coberto");
      kpi(kpis, comLoja, "com link público");

      renderCearaMap(jogos);
      renderCols(document.getElementById("ch-anos"), anos);
      renderBars(
        document.getElementById("ch-contexto"),
        count(jogos, (j) => {
          const list = splitList(j.contexto);
          return list.length ? list : ["Não informado"];
        }),
        "contexto",
        10
      );
      renderBars(
        document.getElementById("ch-lojas"),
        count(jogos, (j) => {
          const ks = Object.entries(j.links || {}).filter(([, v]) => v).map(([k]) => LOJA_LABELS[k] || k);
          return ks.length ? ks : ["Sem link"];
        }),
        "loja"
      );
      renderBars(document.getElementById("ch-plataformas"), count(jogos, (j) => splitList(j.plataformas)), "plataforma");
      renderBars(document.getElementById("ch-cidades"), cidades, "cidade");
      renderBars(document.getElementById("ch-status"), count(jogos, (j) => [j.status || "Sem status"]), "status");
      renderBars(document.getElementById("ch-devs"), devs, "estudio", 10);
      renderBars(document.getElementById("ch-generos"), count(jogos, (j) => splitList(j.generos)), "genero", 10);
      renderBars(document.getElementById("ch-engine"), count(jogos, (j) => splitList(j.engine)), "engine");
      renderIaOverTime(document.getElementById("ch-ia"), jogos);

      const appendMethodNote = (el, text) => {
        if (!el || !el.parentNode) return;
        const p = document.createElement("p");
        p.className = "st-method-note";
        p.style.fontSize = "0.82rem";
        p.style.opacity = "0.75";
        p.style.marginTop = "0.5rem";
        p.textContent = text;
        el.parentNode.insertBefore(p, el.nextSibling);
      };

      const semGenero = jogos.filter((j) => splitList(j.generos).length === 0).length;
      const semEngine = jogos.filter((j) => splitList(j.engine).length === 0).length;
      const semCidade = jogos.filter((j) => splitList(j.cidade).length === 0).length;
      const semIa = jogos.filter((j) => !j.uso_ia || !String(j.uso_ia).trim() || normKey(j.uso_ia) === "sem dados").length;

      const updatedLabel = data.atualizado_em
        ? data.atualizado_em.split("-").reverse().join("/")
        : "data não informada";
      appendMethodNote(
        kpis,
        `Nota metodológica: dados de ${jogos.length} registros em data/jogos.json (última atualização: ${updatedLabel}).`
      );
      appendMethodNote(document.getElementById("ch-cidades"), `Sem informação de cidade: ${semCidade} de ${jogos.length} registros.`);
      appendMethodNote(document.getElementById("ch-generos"), `Sem informação de gênero: ${semGenero} de ${jogos.length} registros.`);
      appendMethodNote(document.getElementById("ch-engine"), `Sem informação de engine: ${semEngine} de ${jogos.length} registros.`);
      appendMethodNote(document.getElementById("ch-ia"), `Sem informação de uso de IA: ${semIa} de ${jogos.length} registros.`);
    })
    .catch(() => {
      document.getElementById("st-updated").textContent = "Não foi possível carregar os dados.";
    });
})();
