(function () {
  "use strict";

  const PRESET_ENGINES = [
    "Unity",
    "Godot",
    "Unreal Engine",
    "GameMaker",
    "Construct",
    "RPG Maker",
    "Phaser",
    "Própria / Web",
  ];

  const CONTEXTO_OPTIONS = [
    "Comercial",
    "Game Jam",
    "Acadêmico / TCC",
    "Lei Paulo Gustavo (Secult CE, 2023)",
    "Lei Paulo Gustavo (Secultfor, 2023)",
    "Lei Aldir Blanc",
    "Edital Secult CE",
  ];

  const ESTETICA_OPTIONS = [
    "Pixel art",
    "Low-poly",
    "3D estilizado",
    "2D ilustrado",
    "Realista",
  ];

  const TEMATICA_OPTIONS = [
    "Cultura Cearense / Nordestina",
    "Povos Indígenas / Folclore",
    "Educativo",
    "Universal / Ficção",
  ];

  function ensureDatalist(id, values) {
    if (document.getElementById(id)) return;
    const dl = document.createElement("datalist");
    dl.id = id;
    dl.innerHTML = values.map((v) => `<option value="${v.replace(/"/g, "&quot;")}"></option>`).join("");
    document.body.appendChild(dl);
  }

  function cleanCsv(val) {
    if (Array.isArray(val)) return val.map((x) => String(x || "").trim()).filter(Boolean).join(", ");
    const s = String(val || "").trim();
    if (s.startsWith("[") && s.endsWith("]")) {
      return s.slice(1, -1).split(",").map((x) => x.replace(/^[\s'"]+|[\s'"]+$/g, "")).filter(Boolean).join(", ");
    }
    return s;
  }

  function inferLinksList(links) {
    if (!links || typeof links !== "object") return [];
    return [links.steam, links.itch, links.google_play, links.site, links.instagram]
      .map((u) => String(u || "").trim())
      .filter(Boolean);
  }

  function mount(gridEl, opts = {}) {
    if (!gridEl) return null;
    const mode = opts.mode || "submit"; // "submit" | "correction" | "admin"
    const p = opts.prefix || mode;
    const isSubmit = mode === "submit";
    const isCorrection = mode === "correction";
    const isAdmin = mode === "admin";
    const reqAttr = isSubmit ? "required" : "";

    ensureDatalist("gf-contexto-opcoes", CONTEXTO_OPTIONS);
    ensureDatalist("gf-estetica-opcoes", ESTETICA_OPTIONS);
    ensureDatalist("gf-tematica-opcoes", TEMATICA_OPTIONS);

    const id = (name) => `${p}-${name}`;

    gridEl.innerHTML = `
      <div class="cf-full" style="border-bottom:1px solid var(--border, #d0d7de); padding-bottom:0.35rem; margin-bottom:0.25rem; font-weight:600;">
        Nível 1 — Link e dados básicos
      </div>

      ${isSubmit ? `
      <label class="cf-field cf-full">
        <span>Link principal (Steam, itch.io ou site)</span>
        <div style="display:flex; gap:0.5rem; align-items:center;">
          <input type="url" id="${id("link-principal")}" name="Link principal" placeholder="https://store.steampowered.com/app/... ou https://estudio.itch.io/jogo" style="flex:1;" />
          <button type="button" id="${id("fetch-btn")}" class="btn-outline">Puxar dados</button>
        </div>
        <small id="${id("fetch-msg")}" class="cf-feedback" aria-live="polite"></small>
      </label>
      ` : ""}

      <label class="cf-field cf-full">
        <span>Nome do jogo ${isSubmit || isAdmin ? "*" : ""}</span>
        <input type="text" id="${id("titulo")}" name="Nome do jogo" ${isSubmit || isAdmin ? "required" : ""} placeholder="Ex: Lendas do Sertão" />
      </label>

      <label class="cf-field cf-full">
        <span>Autor ${isSubmit || isAdmin ? "*" : ""}</span>
        <div style="display:flex; gap:0.5rem; align-items:center; width:100%;">
          <select id="${id("autor-tipo")}" name="Tipo de autor" ${isSubmit ? "required" : ""} style="flex:0 0 165px; width:165px;">
            <option value="">Tipo...</option>
            <option value="Estúdio">Estúdio</option>
            <option value="Desenvolvedor">Desenvolvedor</option>
            <option value="Outro">Outro</option>
          </select>
          <input type="text" id="${id("autor-nome")}" name="Autor" ${isSubmit || isAdmin ? "required" : ""} ${isSubmit ? "disabled placeholder=\"Escolha o tipo primeiro\"" : "placeholder=\"Separe por vírgula\""} style="flex:1 1 auto; min-width:0; width:100%;" />
        </div>
      </label>

      <label class="cf-field">
        <span>Cidade (CE)</span>
        <input type="text" id="${id("cidade")}" name="Cidade" value="${isCorrection ? "" : "Fortaleza"}" />
      </label>

      <label class="cf-field">
        <span>Plataformas</span>
        <input type="text" id="${id("plataformas")}" name="Plataformas" value="${isAdmin ? "PC" : ""}" placeholder="Ex: PC, Web, Mobile" />
      </label>

      <label class="cf-field">
        <span>Status ${isSubmit ? "*" : ""}</span>
        <select id="${id("status")}" name="Status" ${reqAttr}>
          <option value="">Selecione...</option>
          <option value="Lançado">Lançado</option>
          <option value="Em desenvolvimento">Em desenvolvimento</option>
          <option value="Demo">Demo</option>
          <option value="Protótipo">Protótipo</option>
          <option value="Acesso antecipado">Acesso antecipado</option>
        </select>
      </label>

      <label class="cf-field">
        <span>Data de lançamento</span>
        <input type="text" id="${id("data")}" name="Data de lançamento" ${isSubmit ? "disabled placeholder=\"Escolha o status primeiro\"" : "placeholder=\"DD/MM/AAAA, 15 mai. 2023 ou 2026\""} />
      </label>

      <label class="cf-field cf-full">
        <span>Gênero ${isSubmit ? "*" : ""} (o 1º é o gênero principal; os seguintes após vírgula são subgêneros)</span>
        <input type="text" id="${id("generos")}" name="Gênero" ${reqAttr} placeholder="Ex: Ação, Metroidvania, Plataformas" />
        <small id="${id("generos-preview")}" style="opacity:0.85;"></small>
      </label>

      <label class="cf-field">
        <span>Engine / Tecnologia ${isSubmit ? "*" : ""}</span>
        <select id="${id("engine-select")}" name="Engine / Tecnologia" ${reqAttr}>
          <option value="">Selecione...</option>
          ${PRESET_ENGINES.map((e) => `<option value="${e}">${e}</option>`).join("")}
          <option value="__outra__">Outra (escrever)</option>
        </select>
        <input type="text" id="${id("engine-custom")}" placeholder="Digite o nome da engine" style="display:none; margin-top:0.35rem;" />
      </label>

      <label class="cf-field">
        <span>Modelo de distribuição ${isSubmit ? "*" : ""}</span>
        <select id="${id("distribuicao")}" name="Modelo de distribuição" ${reqAttr}>
          <option value="">${isSubmit ? "Selecione..." : "Não informado"}</option>
          <option value="Gratuito">Gratuito</option>
          <option value="Pago">Pago</option>
          <option value="Freemium">Freemium</option>
          <option value="Open Source">Open Source</option>
        </select>
      </label>

      <label class="cf-field cf-full">
        <span>Contexto / Origem / Edital</span>
        <input type="text" id="${id("contexto")}" name="Contexto / Origem / Edital" list="gf-contexto-opcoes" placeholder="Ex: Comercial, Game Jam, Acadêmico / TCC ou Lei Paulo Gustavo (Secult CE, 2023)" />
      </label>

      <label class="cf-field">
        <span>Publicadora</span>
        <input type="text" id="${id("publicadora")}" name="Publicadora" value="${isCorrection ? "" : "Autopublicado"}" placeholder="Ex: Autopublicado, QUByte..." />
      </label>

      <label class="cf-field">
        <span>Uso de IA generativa (opcional)</span>
        <select id="${id("ia")}" name="Uso de IA generativa">
          <option value="">Não informado</option>
          <option value="NoIA">NoIA (sem uso de IA generativa)</option>
          <option value="Usa IA">Usa IA generativa</option>
        </select>
      </label>

      <label class="cf-field cf-full">
        <span>Descrição / Sinopse</span>
        <textarea id="${id("sinopse")}" name="Descrição / Sinopse" rows="3" placeholder="Conte um pouco sobre o jogo..."></textarea>
      </label>

      <div class="cf-full" style="border-bottom:1px solid var(--border, #d0d7de); padding-bottom:0.35rem; margin-top:0.5rem; margin-bottom:0.25rem; font-weight:600;">
        Informações Importantes
      </div>

      <label class="cf-field">
        <span>Estética (opcional)</span>
        <input type="text" id="${id("estetica")}" name="Estética" list="gf-estetica-opcoes" placeholder="Ex: Pixel art, Low-poly, 3D estilizado" />
      </label>

      <label class="cf-field">
        <span>Temática / Recorte Cultural (opcional)</span>
        <input type="text" id="${id("tematica")}" name="Temática / Recorte Cultural" list="gf-tematica-opcoes" placeholder="Ex: Cultura Cearense, Educativo..." />
      </label>

      <label class="cf-field">
        <span>Idiomas disponíveis (opcional)</span>
        <input type="text" id="${id("idiomas")}" name="Idiomas" placeholder="Ex: PT-BR, Inglês, Espanhol" />
      </label>

      <label class="cf-field cf-full">
        <span>Link da imagem da capa</span>
        <input type="url" id="${id("capa")}" name="capa" placeholder="https://..." />
      </label>

      ${isAdmin ? `
      <label class="cf-field"><span>Link Steam</span><input type="url" id="${id("steam")}" placeholder="https://store.steampowered.com/app/..." /></label>
      <label class="cf-field"><span>Link Itch.io</span><input type="url" id="${id("itch")}" placeholder="https://autor.itch.io/jogo" /></label>
      <label class="cf-field"><span>Link Google Play</span><input type="url" id="${id("gplay")}" placeholder="https://play.google.com/..." /></label>
      <label class="cf-field"><span>Link Site</span><input type="url" id="${id("site")}" placeholder="https://..." /></label>
      ` : `
      <label class="cf-field cf-full">
        <span>Links extras:</span>
        <textarea id="${id("links")}" name="Links" rows="2" placeholder="https://store.steampowered.com/...&#10;https://estudio.itch.io/jogo"></textarea>
      </label>
      `}

      ${isSubmit ? `
      <div class="cf-full" style="border-bottom:1px solid var(--border, #d0d7de); padding-bottom:0.35rem; margin-top:0.5rem; font-weight:600;">
        Nível 3 — Contato para verificação
      </div>
      <label class="cf-field cf-full">
        <span>E-mail ou contato de quem registrou (opcional, nunca publicado)</span>
        <input type="email" id="${id("contato")}" name="Contato para verificação (privado)" placeholder="seu@email.com" />
        <small style="opacity:0.75;">Enviado apenas na submissão para ajudar a confirmar a fonte declaratória; nunca é publicado no JSON público.</small>
      </label>
      ` : ""}

      ${isCorrection ? `
      <div class="cf-full" style="border-bottom:1px solid var(--border, #d0d7de); padding-bottom:0.35rem; margin-top:0.5rem; font-weight:600;">
        Nível 3 — Prova e justificativa da correção
      </div>
      <label class="cf-field cf-full">
        <span>Comentário / Prova da correção *</span>
        <textarea id="${id("prova")}" name="Comentário / Prova da correção" rows="3" required placeholder="Explique o que mudou ou cole um link de prova (Steam, Itch.io, Instagram do estúdio, edital...)"></textarea>
      </label>
      ` : ""}

      ${isAdmin ? `
      <div class="cf-full" style="border-bottom:1px solid var(--border, #d0d7de); padding-bottom:0.35rem; margin-top:0.5rem; font-weight:600;">
        Metadados e Validação
      </div>
      <label class="cf-field">
        <span>Validação geral (metadados)</span>
        <select id="${id("validacao")}">
          <option value="nao_verificado">nao_verificado</option>
          <option value="parcialmente_verificado">parcialmente_verificado</option>
          <option value="verificado">verificado</option>
          <option value="divergente">divergente</option>
        </select>
      </label>
      <label class="cf-field">
        <span>Evidência territorial (metadados)</span>
        <input type="text" id="${id("vinculo-evidencia")}" placeholder="Evidência do vínculo territorial..." />
      </label>
      <label class="cf-field cf-full">
        <span>Fontes registradas (metadados.fontes)</span>
        <textarea id="${id("fontes-resumo")}" rows="2" readonly placeholder="Nenhuma fonte registrada"></textarea>
      </label>
      ` : ""}
    `;

    const q = (name) => document.getElementById(id(name));

    function syncFilled() {
      gridEl.querySelectorAll("input, select, textarea").forEach((el) => {
        el.classList.toggle("is-filled", Boolean(String(el.value || "").trim()));
      });
    }

    gridEl.querySelectorAll("input, select, textarea").forEach((el) => {
      el.addEventListener("input", syncFilled);
      el.addEventListener("change", syncFilled);
    });

    const autorTipo = q("autor-tipo");
    const autorNome = q("autor-nome");
    function updateAutorLock() {
      if (!autorTipo || !autorNome) return;
      if (isSubmit) {
        const hasTipo = Boolean(autorTipo.value);
        autorNome.disabled = !hasTipo;
        autorNome.placeholder = hasTipo ? "Ex: Sol & Pixel" : "Escolha o tipo primeiro";
      }
    }
    if (autorTipo) {
      updateAutorLock();
      autorTipo.addEventListener("change", updateAutorLock);
    }

    const statusSel = q("status");
    const dataInput = q("data");
    function updateDateLock() {
      if (!statusSel || !dataInput) return;
      if (isSubmit) {
        const hasStatus = Boolean(statusSel.value);
        dataInput.disabled = !hasStatus;
        dataInput.placeholder = hasStatus ? "Ex: 09/01/2026 ou 2026" : "Escolha o status primeiro";
      }
    }
    if (statusSel) {
      updateDateLock();
      statusSel.addEventListener("change", updateDateLock);
    }

    const genInput = q("generos");
    const genPrev = q("generos-preview");
    function updateGenPreview() {
      if (!genInput || !genPrev) return;
      const parts = genInput.value.split(",").map((s) => s.trim()).filter(Boolean);
      if (!parts.length) {
        genPrev.innerHTML = "";
        return;
      }
      const [first, ...rest] = parts;
      genPrev.innerHTML = `Gênero principal: <strong>${first}</strong>` + (rest.length ? ` · Subgêneros: ${rest.join(", ")}` : "");
    }
    if (genInput) genInput.addEventListener("input", updateGenPreview);

    const engSel = q("engine-select");
    const engCustom = q("engine-custom");
    function updateEngineMode() {
      if (!engSel || !engCustom) return;
      const isOther = engSel.value === "__outra__";
      engCustom.style.display = isOther ? "block" : "none";
      engCustom.required = isOther && isSubmit;
      if (isOther) engCustom.name = "Engine / Tecnologia";
      else engCustom.removeAttribute("name");
    }
    if (engSel) {
      updateEngineMode();
      engSel.addEventListener("change", updateEngineMode);
    }

    function setEngineValue(val) {
      if (!engSel || !engCustom) return;
      const v = String(val || "").trim();
      if (!v) {
        engSel.value = "";
        engCustom.value = "";
      } else {
        const match = PRESET_ENGINES.find((e) => e.toLowerCase() === v.toLowerCase());
        if (match) {
          engSel.value = match;
          engCustom.value = "";
        } else {
          engSel.value = "__outra__";
          engCustom.value = v;
        }
      }
      updateEngineMode();
    }

    function getEngineValue() {
      if (!engSel) return "";
      if (engSel.value === "__outra__") return (engCustom ? engCustom.value : "").trim();
      return engSel.value.trim();
    }

    function setStatusValue(val) {
      if (!statusSel) return;
      const s = String(val || "").trim();
      if (s && !Array.from(statusSel.options).some((opt) => opt.value === s)) {
        const opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        statusSel.appendChild(opt);
      }
      statusSel.value = s || (isAdmin ? "Lançado" : "");
      updateDateLock();
    }

    function fillFromGame(jogo, { fromUrl = "" } = {}) {
      const g = jogo || {};
      const links = g.links || {};
      const tax = g.taxonomia || {};
      const meta = g.metadados && typeof g.metadados === "object" ? g.metadados : {};

      if (q("titulo")) q("titulo").value = g.titulo || g.name || "";
      if (autorTipo) {
        if (fromUrl.includes("steampowered.com") || (!g.autor_tipo && links.steam)) autorTipo.value = "Estúdio";
        else if (fromUrl.includes("itch.io") || (!g.autor_tipo && links.itch)) autorTipo.value = "Desenvolvedor";
        else autorTipo.value = g.autor_tipo || "";
        updateAutorLock();
      }
      if (autorNome) autorNome.value = g.estudio || g.developer || "";
      if (q("cidade")) q("cidade").value = g.cidade || (isCorrection ? "" : "Fortaleza");
      if (q("plataformas")) {
        q("plataformas").value = Array.isArray(g.plataformas) ? g.plataformas.join(", ") : (g.plataformas || (isAdmin ? "PC" : ""));
      }
      setStatusValue(g.status || (fromUrl ? "Lançado" : ""));
      if (dataInput) dataInput.value = g.data_lancamento || (g.ano ? String(g.ano) : "");

      const genList = Array.isArray(g.generos) ? g.generos.join(", ") : (g.generos || "");
      if (genInput) {
        genInput.value = genList;
        updateGenPreview();
      }

      setEngineValue(g.engine || (Array.isArray(tax.engines) ? tax.engines[0] : ""));
      if (q("distribuicao")) q("distribuicao").value = g.distribuicao || "";
      if (q("contexto")) q("contexto").value = g.contexto || "";
      if (q("publicadora")) q("publicadora").value = g.publicadora || (isCorrection ? "" : "Autopublicado");
      if (q("ia")) q("ia").value = g.uso_ia || "";
      if (q("sinopse")) q("sinopse").value = g.sinopse || g.short_description || "";

      const esteticaVal = g.estetica || (Array.isArray(tax.estetica) ? tax.estetica.join(", ") : "");
      if (q("estetica")) q("estetica").value = esteticaVal;
      if (q("tematica")) q("tematica").value = g.tematica || "";
      if (q("idiomas")) q("idiomas").value = cleanCsv(g.idiomas);
      if (q("capa")) q("capa").value = g.capa || g.header_image || "";

      if (isAdmin) {
        if (q("steam")) q("steam").value = links.steam || "";
        if (q("itch")) q("itch").value = links.itch || "";
        if (q("gplay")) q("gplay").value = links.google_play || "";
        if (q("site")) q("site").value = links.site || "";
        if (q("validacao")) q("validacao").value = meta.validacao_geral || g.validacao_geral || "nao_verificado";
        const vinculo = meta.vinculo_territorial && typeof meta.vinculo_territorial === "object" ? meta.vinculo_territorial : {};
        if (q("vinculo-evidencia")) q("vinculo-evidencia").value = vinculo.evidencia || "";
        const fontesArr = Array.isArray(meta.fontes) ? meta.fontes : Array.isArray(g.fontes) ? g.fontes : [];
        if (q("fontes-resumo")) {
          q("fontes-resumo").value = fontesArr.map((f) => `${f.tipo || "fonte"}: ${f.url || ""}`).join("\n");
        }
      } else if (q("links")) {
        const list = inferLinksList(links);
        if (fromUrl && !list.includes(fromUrl)) list.unshift(fromUrl);
        q("links").value = list.join("\n");
      }

      if (isCorrection && q("prova")) q("prova").value = "";
      syncFilled();
    }

    const fetchBtn = q("fetch-btn");
    if (fetchBtn) {
      fetchBtn.addEventListener("click", async () => {
        const linkInput = q("link-principal");
        const linksArea = q("links");
        const msg = q("fetch-msg");
        const url = linkInput ? linkInput.value.trim() : "";
        if (!url) {
          if (msg) msg.textContent = "Informe um link válido antes de puxar dados.";
          return;
        }
        if (linksArea && !linksArea.value.includes(url)) {
          linksArea.value = linksArea.value.trim() ? `${linksArea.value.trim()}\n${url}` : url;
          syncFilled();
        }
        const isLocal = ["127.0.0.1", "localhost"].includes(window.location.hostname);
        if (!isLocal) {
          if (msg) msg.textContent = "Link adicionado aos links extras. Preencha os dados básicos abaixo.";
          return;
        }
        const endpoint = url.includes("steampowered.com")
          ? "/api/import-steam"
          : url.includes("itch.io")
            ? "/api/import-itch"
            : null;
        if (!endpoint) {
          if (msg) msg.textContent = "Link adicionado aos links extras (extração automática suporta Steam e itch.io).";
          return;
        }
        if (msg) msg.textContent = "Puxando dados...";
        try {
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
          fillFromGame(data, { fromUrl: url });
          if (msg) msg.textContent = "Dados extraídos e preenchidos!";
        } catch {
          if (msg) msg.textContent = "Link adicionado aos links extras. Preencha os dados manualmente.";
        }
      });
    }

    function readPayload() {
      const splitCsv = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
      return {
        titulo: (q("titulo")?.value || "").trim(),
        autor_tipo: autorTipo?.value || "",
        estudio: (autorNome?.value || "").trim(),
        cidade: (q("cidade")?.value || "").trim() || "Fortaleza",
        data_lancamento: (dataInput?.value || "").trim(),
        status: statusSel?.value || "Lançado",
        contexto: (q("contexto")?.value || "").trim(),
        publicadora: (q("publicadora")?.value || "").trim(),
        plataformas: splitCsv(q("plataformas")?.value),
        generos: splitCsv(genInput?.value),
        engine: getEngineValue(),
        distribuicao: q("distribuicao")?.value || "",
        estetica: (q("estetica")?.value || "").trim(),
        tematica: (q("tematica")?.value || "").trim(),
        idiomas: splitCsv(q("idiomas")?.value),
        uso_ia: q("ia")?.value || "",
        capa: (q("capa")?.value || "").trim(),
        sinopse: (q("sinopse")?.value || "").trim(),
        links: isAdmin
          ? {
              steam: (q("steam")?.value || "").trim(),
              itch: (q("itch")?.value || "").trim(),
              google_play: (q("gplay")?.value || "").trim(),
              site: (q("site")?.value || "").trim(),
            }
          : undefined,
        metadados_update: isAdmin
          ? {
              validacao_geral: q("validacao")?.value || "nao_verificado",
              ultima_validacao: new Date().toISOString().slice(0, 10),
              vinculo_evidencia: (q("vinculo-evidencia")?.value || "").trim(),
            }
          : undefined,
      };
    }

    syncFilled();
    return {
      fillFromGame,
      readPayload,
      syncFilled,
      getEl: q,
      getEngineValue,
    };
  }

  window.JogosGameForm = { mount, PRESET_ENGINES };
})();
