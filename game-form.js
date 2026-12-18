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

  function tip(text) {
    const safe = String(text || "").replace(/"/g, "&quot;");
    return `<span class="gf-help" tabindex="0" title="${safe}" data-tip="${safe}" aria-label="${safe}">?</span>`;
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
      <div class="gf-section-box" data-sec="1">
      <div class="cf-full gf-section-title" data-sec="1">
        1. Identificação e Autoria
      </div>

      ${isSubmit ? `
      <label class="cf-field cf-full">
        <span>Link principal (Steam, itch.io, App Store, Google Play ou site) ${tip("Cole a URL principal do jogo para tentar preencher os dados automaticamente.")}</span>
        <div style="display:flex; gap:0.5rem; align-items:center;">
          <input type="url" id="${id("link-principal")}" name="Link principal" placeholder="https://store.steampowered.com/app/... ou https://estudio.itch.io/jogo" style="flex:1;" />
          <button type="button" id="${id("fetch-btn")}" class="btn-outline">Puxar dados</button>
        </div>
        <small id="${id("fetch-msg")}" class="cf-feedback" aria-live="polite"></small>
      </label>
      ` : ""}

      <label class="cf-field cf-full">
        <span>Nome do jogo ${isSubmit || isAdmin ? "*" : ""} ${tip("Título oficial do jogo como aparece na loja ou página.")}</span>
        <input type="text" id="${id("titulo")}" name="Nome do jogo" ${isSubmit || isAdmin ? "required" : ""} placeholder="Ex: Lendas do Sertão" />
      </label>

      <label class="cf-field cf-full">
        <span>Autor ${isSubmit || isAdmin ? "*" : ""} ${tip("Escolha se é Estúdio, Desenvolvedor ou Outro e informe o(s) nome(s) separados por vírgula.")}</span>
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
        <span>Tipo ${isSubmit ? "*" : ""} ${tip("Indique se o jogo é Digital (computador, console, mobile, web) ou Analógico (tabuleiro, cartas, RPG de mesa).")}</span>
        <select id="${id("tipo")}" name="Tipo" ${reqAttr}>
          <option value="Digital" ${isCorrection ? "" : "selected"}>Digital</option>
          <option value="Analógico">Analógico</option>
        </select>
      </label>

      <label class="cf-field">
        <span>Cidade (CE) ${tip("Município cearense onde o jogo ou estúdio está sediado.")}</span>
        <input type="text" id="${id("cidade")}" name="Cidade" value="${isCorrection ? "" : "Fortaleza"}" />
      </label>

      <label class="cf-field">
        <span>Plataformas ${tip("Onde o jogo roda (ex: PC, Web, Android, iOS, Console), separadas por vírgula.")}</span>
        <input type="text" id="${id("plataformas")}" name="Plataformas" value="${isAdmin ? "PC" : ""}" placeholder="Ex: PC, Web, Mobile" />
      </label>

      <label class="cf-field">
        <span>Publicadora ${tip("Quem publicou o jogo. Deixe Autopublicado se foi lançado pelo próprio estúdio/dev.")}</span>
        <input type="text" id="${id("publicadora")}" name="Publicadora" value="${isCorrection ? "" : "Autopublicado"}" placeholder="Ex: Autopublicado, QUByte..." />
      </label>

      <label class="cf-field cf-full">
        <span>Contexto / Origem / Edital ${tip("Como o projeto nasceu: Comercial, Game Jam, Acadêmico / TCC ou Edital (ex: Lei Paulo Gustavo).")}</span>
        <input type="text" id="${id("contexto")}" name="Contexto / Origem / Edital" list="gf-contexto-opcoes" placeholder="Ex: Comercial, Game Jam, Acadêmico / TCC ou Lei Paulo Gustavo (Secult CE, 2023)" />
      </label>

      </div>

      <div class="gf-section-box" data-sec="2">
      <div class="cf-full gf-section-title" data-sec="2">
        2. Lançamento e Origem
      </div>

      <label class="cf-field">
        <span>Status ${isSubmit ? "*" : ""} ${tip("Estágio atual do projeto (Lançado, Em desenvolvimento, Demo, Protótipo ou Acesso antecipado).")}</span>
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
        <span id="${id("data-label")}">Data de lançamento ${tip("Data em que o jogo/build ficou disponível para jogar na plataforma (DD/MM/AAAA ou ano). Para jogos em desenvolvimento sem produto disponível, informe previsão opcional ou deixe vazio.")}</span>
        <input type="text" id="${id("data")}" name="Data de lançamento" ${isSubmit ? "disabled placeholder=\"Escolha o status primeiro\"" : "placeholder=\"DD/MM/AAAA, 15 mai. 2023 ou 2026\""} />
      </label>

      </div>

      <div class="gf-section-box" data-sec="3">
      <div class="cf-full gf-section-title" data-sec="3">
        3. Classificação e Tecnologia
      </div>

      <label class="cf-field cf-full">
        <span>Gênero ${isSubmit ? "*" : ""} (o 1º é o gênero principal; os seguintes após vírgula são subgêneros) ${tip("Liste separados por vírgula. O primeiro define o gênero principal e os demais entram como subgêneros.")}</span>
        <input type="text" id="${id("generos")}" name="Gênero" ${reqAttr} placeholder="Ex: Ação, Metroidvania, Plataformas" />
        <small id="${id("generos-preview")}" style="opacity:0.85;"></small>
      </label>

      <label class="cf-field">
        <span>Engine / Tecnologia ${tip("Motor gráfico ou framework usado no desenvolvimento (ex: Unity, Godot, Unreal).")}</span>
        <select id="${id("engine-select")}" name="Engine / Tecnologia">
          <option value="">Selecione...</option>
          ${PRESET_ENGINES.map((e) => `<option value="${e}">${e}</option>`).join("")}
          <option value="__outra__">Outra (escrever)</option>
        </select>
        <input type="text" id="${id("engine-custom")}" placeholder="Digite o nome da engine" style="display:none; margin-top:0.35rem;" />
      </label>

      <label class="cf-field">
        <span>Modelo de distribuição ${isSubmit ? "*" : ""} ${tip("Como o jogo é distribuído: Gratuito, Pago, Freemium ou Open Source.")}</span>
        <select id="${id("distribuicao")}" name="Modelo de distribuição" ${reqAttr}>
          <option value="">${isSubmit ? "Selecione..." : "Não informado"}</option>
          <option value="Gratuito">Gratuito</option>
          <option value="Pago">Pago</option>
          <option value="Freemium">Freemium</option>
          <option value="Open Source">Open Source</option>
        </select>
      </label>

      <label class="cf-field">
        <span>Uso de IA generativa (opcional) ${tip("Informe se houve uso de IA generativa na produção ou se é NoIA.")}</span>
        <select id="${id("ia")}" name="Uso de IA generativa">
          <option value="">Não informado</option>
          <option value="NoIA">NoIA (sem uso de IA generativa)</option>
          <option value="Usa IA">Usa IA generativa</option>
        </select>
      </label>

      </div>

      <div class="gf-section-box" data-sec="4">
      <div class="cf-full gf-section-title" data-sec="4">
        4. Descrição, Estética e Links
      </div>

      <label class="cf-field cf-full">
        <span>Descrição / Sinopse ${tip("Resumo curto sobre a proposta, história ou mecânica do jogo.")}</span>
        <textarea id="${id("sinopse")}" name="Descrição / Sinopse" rows="3" placeholder="Conte um pouco sobre o jogo..."></textarea>
      </label>

      <label class="cf-field">
        <span>Estética (opcional) ${tip("Estilo visual predominante (ex: Pixel art, Low-poly, 3D estilizado, 2D ilustrado).")}</span>
        <input type="text" id="${id("estetica")}" name="Estética" list="gf-estetica-opcoes" placeholder="Ex: Pixel art, Low-poly, 3D estilizado" />
      </label>

      <label class="cf-field">
        <span>Temática / Recorte Cultural (opcional) ${tip("Tema central ou recorte cultural do jogo (ex: Cultura Cearense, Educativo, Ficção).")}</span>
        <input type="text" id="${id("tematica")}" name="Temática / Recorte Cultural" list="gf-tematica-opcoes" placeholder="Ex: Cultura Cearense, Educativo..." />
      </label>

      <label class="cf-field">
        <span>Idiomas disponíveis (opcional) ${tip("Idiomas suportados no jogo, separados por vírgula (ex: PT-BR, Inglês).")}</span>
        <input type="text" id="${id("idiomas")}" name="Idiomas" placeholder="Ex: PT-BR, Inglês, Espanhol" />
      </label>

      <label class="cf-field cf-full">
        <span>Link da imagem da capa ${tip("URL direta da imagem de capa/banner do jogo (https://...).")}</span>
        <input type="url" id="${id("capa")}" name="capa" placeholder="https://..." />
      </label>

      ${isAdmin ? `
      <label class="cf-field"><span>Link Steam ${tip("URL da página do jogo na Steam.")}</span><input type="url" id="${id("steam")}" placeholder="https://store.steampowered.com/app/..." /></label>
      <label class="cf-field"><span>Link Itch.io ${tip("URL da página do jogo no itch.io.")}</span><input type="url" id="${id("itch")}" placeholder="https://autor.itch.io/jogo" /></label>
      <label class="cf-field"><span>Link Google Play ${tip("URL do jogo na Google Play Store.")}</span><input type="url" id="${id("gplay")}" placeholder="https://play.google.com/..." /></label>
      <label class="cf-field"><span>Link Site ${tip("Site oficial ou página alternativa do jogo/estúdio.")}</span><input type="url" id="${id("site")}" placeholder="https://..." /></label>
      ` : `
      <label class="cf-field cf-full">
        <span>Links extras: ${tip("Outros links oficiais (Steam, itch.io, site, redes), um por linha.")}</span>
        <textarea id="${id("links")}" name="Links" rows="2" placeholder="https://store.steampowered.com/...&#10;https://estudio.itch.io/jogo"></textarea>
      </label>
      `}

      </div>

      ${isSubmit ? `
      <div class="cf-full" style="border-bottom:1px solid var(--border, #d0d7de); padding-bottom:0.35rem; margin-top:0.5rem; font-weight:600;">
        Nível 3 — Contato para verificação
      </div>
      <label class="cf-field cf-full">
        <span>E-mail ou contato de quem registrou (opcional, nunca publicado) ${tip("Usado apenas pela curadoria para confirmar dados se necessário; nunca é publicado.")}</span>
        <input type="email" id="${id("contato")}" name="Contato para verificação (privado)" placeholder="seu@email.com" />
        <small style="opacity:0.75;">Enviado apenas na submissão para ajudar a confirmar a fonte declaratória; nunca é publicado no JSON público.</small>
      </label>
      ` : ""}

      ${isCorrection ? `
      <div class="cf-full" style="border-bottom:1px solid var(--border, #d0d7de); padding-bottom:0.35rem; margin-top:0.5rem; font-weight:600;">
        Nível 3 — Prova e justificativa da correção
      </div>
      <label class="cf-field cf-full">
        <span>Comentário / Prova da correção * ${tip("Explique o que precisa ser corrigido e cole um link de referência se tiver.")}</span>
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
      gridEl.querySelectorAll(".gf-help").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = el.getAttribute("data-open") === "1";
        gridEl.querySelectorAll(".gf-help[data-open='1']").forEach((x) => x.removeAttribute("data-open"));
        if (!isOpen) el.setAttribute("data-open", "1");
      });
    });

    gridEl.querySelectorAll("input, select, textarea").forEach((el) => {
        el.classList.toggle("is-filled", Boolean(String(el.value || "").trim()));
      });
    }

    gridEl.querySelectorAll(".gf-help").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = el.getAttribute("data-open") === "1";
        gridEl.querySelectorAll(".gf-help[data-open='1']").forEach((x) => x.removeAttribute("data-open"));
        if (!isOpen) el.setAttribute("data-open", "1");
      });
    });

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
    const dataLabel = q("data-label");
    function updateDateLock() {
      if (!statusSel || !dataInput) return;
      const val = statusSel.value;
      const isDev = val === "Em desenvolvimento";
      if (dataLabel && dataLabel.firstChild && dataLabel.firstChild.nodeType === 3) {
        dataLabel.firstChild.nodeValue = isDev
          ? "Previsão de lançamento (opcional) "
          : "Data de lançamento ";
      }
      if (isSubmit) {
        const hasStatus = Boolean(val);
        dataInput.disabled = !hasStatus;
        dataInput.placeholder = !hasStatus
          ? "Escolha o status primeiro"
          : isDev
            ? "Ex: Em breve, 2027 ou deixe vazio"
            : "Ex: 09/01/2026 ou 2026";
      } else if (isDev) {
        dataInput.placeholder = "Ex: Em breve, 2027 ou deixe vazio";
      } else {
        dataInput.placeholder = "DD/MM/AAAA, 15 mai. 2023 ou 2026";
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
      engCustom.required = false;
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
      if (q("tipo")) q("tipo").value = g.tipo || "Digital";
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
        const apiBase = window.JOGOS_IMPORT_API || (isLocal ? "" : "https://jogos-import-proxy.diegolimd3.workers.dev");
        const workerBase = "https://jogos-import-proxy.diegolimd3.workers.dev";
        const endpoint = url.includes("steampowered.com")
          ? `${apiBase}/api/import-steam`
          : url.includes("itch.io")
            ? `${apiBase}/api/import-itch`
            : url.includes("apps.apple.com")
              ? `${workerBase}/api/import-appstore`
              : url.includes("play.google.com")
                ? `${workerBase}/api/import-gplay`
                : null;
        if (!endpoint) {
          if (msg) msg.textContent = "Link adicionado aos links extras (extração automática suporta Steam, itch.io, App Store e Google Play).";
          return;
        }
        if (msg) msg.textContent = "Puxando dados... 25%";
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url, itch_url: url, steam_input: url }),
          });
          if (msg) msg.textContent = "Processando resposta... 75%";
          const payload = await res.json();
          const data = payload.jogo || payload;
          if (!res.ok || payload.error) {
            if (msg) msg.textContent = payload.error || "Não foi possível extrair os dados automaticamente.";
            return;
          }
          fillFromGame(data, { fromUrl: url });
          if (msg) msg.textContent = "Dados extraídos e preenchidos! (100%)";
        } catch {
          if (msg) msg.textContent = "Link adicionado aos links extras. Preencha os dados manualmente.";
        }
      });
    }

    function readPayload() {
      const splitCsv = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
      return {
        titulo: (q("titulo")?.value || "").trim(),
        tipo: q("tipo")?.value || "Digital",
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
