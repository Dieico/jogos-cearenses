(() => {
  function getTheme() {
    const cs = getComputedStyle(document.body);
    const val = (name, fb) => cs.getPropertyValue(name).trim() || fb;
    return {
      bg: val("--bg", "#f7f6f2"),
      surface: val("--surface", "#ffffff"),
      accent: val("--accent", "#0b57d0"),
      accentSoft: val("--accent-soft", "#e4ebf7"),
      border: val("--border", "#d0cdc4"),
      text: val("--text", "#161616"),
      muted: val("--text-muted", "#5a5a5a"),
      fontDisplay: val("--font-display", "Space Grotesk, system-ui, sans-serif"),
      fontBody: val("--font-body", "Inter, system-ui, sans-serif"),
    };
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function truncateText(ctx, text, maxWidth) {
    const s = String(text || "");
    if (ctx.measureText(s).width <= maxWidth) return s;
    let lo = 0;
    let hi = s.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(s.slice(0, mid) + "…").width <= maxWidth) lo = mid;
      else hi = mid - 1;
    }
    return s.slice(0, Math.max(1, lo)) + "…";
  }

  async function svgToImage(svgEl, theme) {
    const clone = svgEl.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = `
      .ce-outline { fill: #edeae0; stroke: #b8b3a6; stroke-width: 1.5; }
      .ce-pin { fill: ${theme.accent}; fill-opacity: 0.9; stroke: #ffffff; stroke-width: 2; }
      .ce-pin-group.is-active .ce-pin { stroke: #161616; stroke-width: 2.5; }
      .ce-pin-count { font-family: ${theme.fontBody}; font-size: 9px; font-weight: 700; fill: #ffffff; text-anchor: middle; dominant-baseline: central; }
      .ce-pin-label { font-family: ${theme.fontBody}; font-size: 10px; font-weight: 600; fill: ${theme.text}; paint-order: stroke; stroke: #edeae0; stroke-width: 3px; stroke-linejoin: round; }
    `;
    clone.insertBefore(style, clone.firstChild);
    const svgStr = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function renderCardToPngBlob(card) {
    const theme = getTheme();
    const titleEl = card.querySelector(".chart-card-head h2") || card.querySelector("h2");
    const subEl = card.querySelector("p.st-note, p.ar-sub");
    const title = titleEl ? titleEl.textContent.trim() : "Gráfico";
    const sub = subEl ? subEl.textContent.trim() : "";

    const barsWrap = card.querySelector(".st-bars, .ar-bars");
    const colsWrap = card.querySelector(".st-cols, .ar-cols");
    const iaColsWrap = card.querySelector(".st-ia-cols");
    const mapSvg = card.querySelector("#ch-mapa svg");

    const scale = 2;
    const W = 760;
    const pad = 28;
    const footerH = 44;

    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");
    mctx.font = `700 20px ${theme.fontDisplay}`;
    const titleLines = wrapLines(mctx, title, W - pad * 2);
    mctx.font = `400 13px ${theme.fontBody}`;
    const subLines = sub ? wrapLines(mctx, sub, W - pad * 2) : [];

    const headerH = pad + titleLines.length * 26 + (subLines.length ? 6 + subLines.length * 18 : 0) + 18;

    let bodyH = 220;
    let barItems = [];
    let colItems = [];
    let iaItems = [];
    let mapImg = null;
    let cityButtons = [];

    if (barsWrap) {
      const rows = [...barsWrap.querySelectorAll(".st-row, .ar-row")];
      barItems = rows.map((r) => {
        const lbl = r.querySelector(".st-label, .ar-label")?.textContent.trim() || "";
        const val = r.querySelector(".st-val, .ar-val")?.textContent.trim() || "";
        const fill = r.querySelector(".st-fill, .ar-fill");
        const wStr = fill?.style.width || "0%";
        const pct = Math.max(0, Math.min(100, parseFloat(wStr) || 0)) / 100;
        return { lbl, val, pct };
      });
      bodyH = Math.max(90, barItems.length * 30 + 10);
    } else if (colsWrap) {
      const cols = [...colsWrap.querySelectorAll(".st-col, .ar-col")];
      colItems = cols.map((c) => {
        const val = c.querySelector(".st-colval, .ar-colval")?.textContent.trim() || "";
        const lbl = c.querySelector(".st-collabel, .ar-collabel")?.textContent.trim() || "";
        const bar = c.querySelector(".st-colbar, .ar-colbar");
        const hPx = parseFloat(bar?.style.height || "0") || 0;
        return { val, lbl, hPx };
      });
      bodyH = 230;
    } else if (iaColsWrap) {
      iaItems = [...iaColsWrap.querySelectorAll(".st-ia-group")].map((g) => {
        const year = g.querySelector(".st-ia-year")?.textContent.trim() || "";
        const bars = [...g.querySelectorAll(".st-ia-barwrap")];
        const noia = Number(bars[0]?.querySelector(".st-ia-val")?.textContent.trim() || "0") || 0;
        const usa = Number(bars[1]?.querySelector(".st-ia-val")?.textContent.trim() || "0") || 0;
        return { year, noia, usa };
      });
      bodyH = 220;
    } else if (mapSvg) {
      mapImg = await svgToImage(mapSvg, theme);
      cityButtons = [...card.querySelectorAll(".st-map-city-btn")].map((b) => b.textContent.trim());
      bodyH = 380;
    }

    const H = headerH + bodyH + footerH + 10;
    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    // Background card
    ctx.fillStyle = theme.surface;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    // Header text
    let y = pad;
    ctx.fillStyle = theme.text;
    ctx.font = `700 20px ${theme.fontDisplay}`;
    ctx.textBaseline = "top";
    for (const line of titleLines) {
      ctx.fillText(line, pad, y);
      y += 26;
    }
    if (subLines.length) {
      y += 4;
      ctx.fillStyle = theme.muted;
      ctx.font = `400 13px ${theme.fontBody}`;
      for (const line of subLines) {
        ctx.fillText(line, pad, y);
        y += 18;
      }
    }

    const bodyTop = headerH;

    if (barsWrap) {
      const labelW = 210;
      const valW = 84;
      const trackX = pad + labelW + 12;
      const trackW = W - trackX - pad - valW - 10;
      ctx.textBaseline = "middle";
      barItems.forEach((it, idx) => {
        const rowY = bodyTop + idx * 30 + 12;
        ctx.fillStyle = theme.text;
        ctx.font = `500 13px ${theme.fontBody}`;
        ctx.textAlign = "left";
        ctx.fillText(truncateText(ctx, it.lbl, labelW), pad, rowY);

        ctx.fillStyle = theme.accentSoft;
        ctx.fillRect(trackX, rowY - 7, trackW, 14);
        ctx.fillStyle = theme.accent;
        ctx.fillRect(trackX, rowY - 7, Math.max(4, trackW * it.pct), 14);

        ctx.fillStyle = theme.text;
        ctx.font = `700 13px ${theme.fontBody}`;
        ctx.textAlign = "right";
        ctx.fillText(it.val, W - pad, rowY);
      });
      ctx.textAlign = "left";
    } else if (colsWrap && colItems.length) {
      const maxH = Math.max(1, ...colItems.map((c) => c.hPx));
      const chartLeft = pad;
      const chartW = W - pad * 2;
      const colStep = chartW / colItems.length;
      const barW = Math.min(48, Math.max(16, colStep * 0.62));
      const baseBottom = bodyTop + 185;
      const maxBarH = 140;

      colItems.forEach((c, idx) => {
        const cx = chartLeft + colStep * idx + colStep / 2;
        const bh = Math.max(4, (c.hPx / maxH) * maxBarH);
        const bx = cx - barW / 2;
        const by = baseBottom - bh;

        ctx.fillStyle = theme.accent;
        ctx.fillRect(bx, by, barW, bh);

        ctx.fillStyle = theme.text;
        ctx.font = `700 12px ${theme.fontBody}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(c.val, cx, by - 5);

        ctx.fillStyle = theme.muted;
        ctx.font = `500 12px ${theme.fontBody}`;
        ctx.textBaseline = "top";
        ctx.fillText(c.lbl, cx, baseBottom + 8);
      });
      ctx.textAlign = "left";
    } else if (iaItems.length) {
      // Legend
      ctx.font = `500 12px ${theme.fontBody}`;
      ctx.textBaseline = "middle";
      ctx.fillStyle = theme.accent;
      ctx.fillRect(pad, bodyTop + 4, 10, 10);
      ctx.fillStyle = theme.text;
      ctx.fillText("NoIA", pad + 16, bodyTop + 9);
      ctx.fillStyle = "#c26a00";
      ctx.fillRect(pad + 70, bodyTop + 4, 10, 10);
      ctx.fillStyle = theme.text;
      ctx.fillText("Usa IA", pad + 86, bodyTop + 9);

      const maxV = Math.max(1, ...iaItems.flatMap((it) => [it.noia, it.usa]));
      const chartW = W - pad * 2;
      const step = chartW / iaItems.length;
      const baseBottom = bodyTop + 185;
      const maxH = 120;
      const bw = 16;

      iaItems.forEach((it, idx) => {
        const cx = pad + step * idx + step / 2;
        [
          { val: it.noia, x: cx - bw - 2, color: theme.accent },
          { val: it.usa, x: cx + 2, color: "#c26a00" },
        ].forEach((b) => {
          const bh = b.val ? Math.max(4, (b.val / maxV) * maxH) : 0;
          if (bh > 0) {
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, baseBottom - bh, bw, bh);
            ctx.fillStyle = theme.text;
            ctx.font = `700 11px ${theme.fontBody}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillText(String(b.val), b.x + bw / 2, baseBottom - bh - 3);
          }
        });
        ctx.fillStyle = theme.muted;
        ctx.font = `500 12px ${theme.fontBody}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(it.year, cx, baseBottom + 8);
      });
      ctx.textAlign = "left";
    } else if (mapImg) {
      const mapW = 300;
      const mapH = 350;
      ctx.fillStyle = theme.bg;
      ctx.fillRect(pad, bodyTop, mapW, mapH);
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, bodyTop, mapW, mapH);
      ctx.drawImage(mapImg, pad + 6, bodyTop + 6, mapW - 12, mapH - 12);

      let lx = pad + mapW + 24;
      let ly = bodyTop + 8;
      ctx.fillStyle = theme.text;
      ctx.font = `700 14px ${theme.fontDisplay}`;
      ctx.textBaseline = "top";
      ctx.fillText("Cidades catalogadas", lx, ly);
      ly += 26;

      ctx.font = `500 13px ${theme.fontBody}`;
      cityButtons.slice(0, 14).forEach((label) => {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(lx, ly + 4, 8, 8);
        ctx.fillStyle = theme.text;
        ctx.fillText(label, lx + 16, ly);
        ly += 22;
      });
    }

    // Footer watermark with site name
    const footerY = H - footerH;
    ctx.fillStyle = theme.bg;
    ctx.fillRect(2, footerY, W - 4, footerH - 2);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, footerY);
    ctx.lineTo(W, footerY);
    ctx.stroke();

    ctx.textBaseline = "middle";
    ctx.fillStyle = theme.accent;
    ctx.font = `700 14px ${theme.fontDisplay}`;
    const brand = "jogoscearenses.com.br";
    ctx.fillText(brand, pad, footerY + footerH / 2);

    const brandW = ctx.measureText(brand).width;
    ctx.fillStyle = theme.muted;
    ctx.font = `400 12px ${theme.fontBody}`;
    ctx.fillText("  ·  Acervo aberto de jogos digitais do Ceará", pad + brandW, footerY + footerH / 2);

    const dateStr = `Gerado em ${new Date().toLocaleDateString("pt-BR")}`;
    ctx.textAlign = "right";
    ctx.fillText(dateStr, W - pad, footerY + footerH / 2);
    ctx.textAlign = "left";

    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  function enhanceChartCards() {
    const cards = document.querySelectorAll(".st-card[data-help], .ar-card[data-help]");
    cards.forEach((card) => {
      if (card.dataset.enhanced === "1") return;
      const h2 = card.querySelector(":scope > h2");
      if (!h2) return;
      card.dataset.enhanced = "1";

      const head = document.createElement("div");
      head.className = "chart-card-head";
      h2.parentNode.insertBefore(head, h2);
      head.appendChild(h2);

      const tools = document.createElement("div");
      tools.className = "chart-tools";

      const helpText = card.getAttribute("data-help") || "";
      if (helpText) {
        const helpWrap = document.createElement("span");
        helpWrap.className = "chart-help";
        helpWrap.tabIndex = 0;
        helpWrap.setAttribute("aria-label", "Explicação matemática dos dados");
        helpWrap.textContent = "?";

        const tip = document.createElement("span");
        tip.className = "chart-help-tip";
        tip.setAttribute("role", "tooltip");
        tip.textContent = helpText;
        helpWrap.appendChild(tip);
        tools.appendChild(helpWrap);
      }

      const canRenderImage = Boolean(card.querySelector(".st-bars, .ar-bars, .st-cols, .ar-cols, .st-ia-cols, #ch-mapa"));
      if (canRenderImage) {
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "chart-copy-btn";
        copyBtn.textContent = "[copiar]";
        copyBtn.title = "Copiar imagem do gráfico com assinatura do site";

        copyBtn.addEventListener("click", async () => {
          const original = "[copiar]";
          copyBtn.disabled = true;
          try {
            const blob = await renderCardToPngBlob(card);
            if (!blob) throw new Error("Falha ao gerar PNG");
            if (navigator.clipboard && window.ClipboardItem) {
              await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
              copyBtn.textContent = "[copiado!]";
            } else {
              throw new Error("Clipboard image unsupported");
            }
          } catch {
            try {
              const blob = await renderCardToPngBlob(card);
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "jogos-cearenses-grafico.png";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
              copyBtn.textContent = "[baixado!]";
            } catch {
              copyBtn.textContent = "[erro]";
            }
          } finally {
            setTimeout(() => {
              copyBtn.textContent = original;
              copyBtn.disabled = false;
            }, 1800);
          }
        });
        tools.appendChild(copyBtn);
      }

      head.appendChild(tools);
    });
  }

  function initAboutModal() {
    const btn = document.getElementById("open-about-btn");
    if (!btn || document.getElementById("about-modal")) return;

    const months = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
    const now = new Date();
    const abntDate = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const citation = `JOGOS CEARENSES. Diretório aberto de jogos digitais feitos no Ceará. Disponível em: <https://jogoscearenses.com.br>. Acesso em: ${abntDate}.`;

    const modal = document.createElement("div");
    modal.id = "about-modal";
    modal.className = "modal-backdrop";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="modal-dialog modal-about" role="dialog" aria-modal="true" aria-labelledby="about-title">
        <div class="tl-header">
          <div>
            <h2 id="about-title">Sobre /jogos-cearenses/</h2>
            <p class="tl-subtitle">Critérios do acervo e como contribuir</p>
          </div>
          <button type="button" class="modal-close-inline" data-close-about aria-label="Fechar sobre">[x]</button>
        </div>
        <div class="about-body">
          <p>
            O <strong>Jogos Cearenses</strong> é um diretório independente e aberto dedicado a registrar
            jogos digitais feitos por desenvolvedores e estúdios do Ceará — incluindo jogos comerciais, projetos
            de faculdade, game jams, demos e marcos históricos.
          </p>
          <hr class="dir-hr" />
          <section class="download-section">
            <h3 class="download-section-title">O que entra no acervo (definição de jogo cearense)</h3>
            <ul>
              <li>Desenvolvido por estúdio ou coletivo sediado no Ceará;</li>
              <li>Criado ou dirigido por pessoa(s) nascida(s) ou residente(s) no Ceará durante a produção;</li>
              <li>Produzido em iniciativas, instituições de ensino, Game Jams ou editais do Ceará.</li>
            </ul>
            <p>
              <a href="./docs/metodologia_validacao.md" target="_blank" rel="noopener noreferrer">[ver metodologia de validação e metadados →]</a> ·
              Licença: <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
            </p>
          </section>
          <hr class="dir-hr" />
          <section class="download-section">
            <h3 class="download-section-title">Colaboradores</h3>
            <p>
              Este acervo é construído de forma aberta com a ajuda de desenvolvedores, pesquisadores e membros da comunidade cearense que enviam jogos, correções e fontes. Quer colaborar? Envie um jogo ou correção pelo site.
            </p>
          </section>
          <hr class="dir-hr" />
          <section class="download-section">
            <h3 class="download-section-title">Como citar este acervo (ABNT)</h3>
            <div class="contact-email-box">
              <code id="abnt-citation-text"></code>
              <button type="button" id="copy-citation-btn" class="btn-outline">[copiar citação]</button>
            </div>
          </section>
          <hr class="dir-hr" />
          <p>
            Faltou algum jogo ou encontrou algum erro? Escreva para
            <a href="mailto:contato@jogoscearenses.com.br?subject=Jogos%20Cearenses">contato@jogoscearenses.com.br</a>.
          </p>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector("#abnt-citation-text").textContent = citation;

    const close = () => {
      modal.hidden = true;
      document.body.style.overflow = "";
    };
    btn.addEventListener("click", () => {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      const closeBtn = modal.querySelector("[data-close-about]");
      if (closeBtn) closeBtn.focus();
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-close-about]")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) close();
    });
    const copyBtn = modal.querySelector("#copy-citation-btn");
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(citation);
        copyBtn.textContent = "Copiado!";
        setTimeout(() => (copyBtn.textContent = "[copiar citação]"), 1800);
      } catch {
        copyBtn.textContent = "Selecione e copie";
      }
    });
  }

  window.enhanceChartCards = enhanceChartCards;
  document.addEventListener("DOMContentLoaded", () => {
    enhanceChartCards();
    initAboutModal();
  });
})();
