(() => {
  if (location.port !== "8001") return;
  if (document.getElementById("admin-toolbar")) return;

  const header = document.querySelector(".dir-header") || document.body;
  const tbody = document.getElementById("catalog-tbody");
  let editMode = false;
  let gamesCache = null;

  async function getGamesMap() {
    if (!gamesCache) {
      const res = await fetch(`./data/jogos.json?v=${Date.now()}`, { cache: "no-store" });
      const data = await res.json();
      gamesCache = new Map((data.jogos || []).map((j) => [j.id, j]));
    }
    return gamesCache;
  }

  // Barra local de administração (injetada somente via scripts/admin.py)
  const bar = document.createElement("div");
  bar.id = "admin-toolbar";
  bar.className = "admin-toolbar";
  bar.innerHTML = `
    <span class="admin-toolbar-label">Admin local:</span>
    ${tbody ? '<button type="button" id="la-edit-mode" class="link-btn">[modo edição: OFF]</button>' : ""}
    <button type="button" id="la-add-btn" class="link-btn link-btn-accent">[+ adicionar jogo]</button>
    <a href="/admin" target="_blank" rel="noopener noreferrer" class="link-btn">[admin / importar]</a>
    <button type="button" id="la-arrec-btn" class="link-btn">[atualizar arrecadação]</button>
    <button type="button" id="la-publish-btn" class="link-btn">[publicar no GitHub]</button>
  `;
  if (header === document.body) {
    document.body.prepend(bar);
  } else {
    header.prepend(bar);
  }

  // Modal dinâmico Adicionar / Editar jogo
  const modal = document.createElement("div");
  modal.id = "admin-game-modal";
  modal.className = "modal-backdrop";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="modal-dialog modal-about" role="dialog" aria-modal="true" aria-labelledby="la-modal-title">
      <div class="tl-header">
        <div>
          <h2 id="la-modal-title">Adicionar jogo</h2>
          <p class="tl-subtitle">Cadastro e edição local direto no catálogo</p>
        </div>
        <button type="button" class="modal-close-inline" data-la-close aria-label="Fechar">[x]</button>
      </div>
      <div class="about-body">
        <div id="la-import-box" class="admin-import-box">
          <div class="admin-import-row">
            <input type="text" id="la-steam-in" placeholder="URL ou AppID da Steam" />
            <button type="button" id="la-steam-btn" class="btn-outline">Puxar da Steam</button>
          </div>
          <div class="admin-import-row">
            <input type="url" id="la-itch-in" placeholder="URL do Itch.io (https://...itch.io/...)" />
            <button type="button" id="la-itch-btn" class="btn-outline">Puxar do Itch.io</button>
          </div>
          <p id="la-import-msg" class="cf-feedback" aria-live="polite"></p>
        </div>

        <form id="la-form" class="contact-form">
          <input type="hidden" id="la-id" />
          <div class="contact-form-grid">
            <label class="cf-field cf-full"><span>Nome do jogo *</span><input type="text" id="la-titulo" required /></label>
            <label class="cf-field cf-full">
              <span>Autor *</span>
              <div style="display:flex; gap:0.5rem; align-items:center; width:100%;">
                <select id="la-autor-tipo" style="flex:0 0 155px; width:155px;">
                  <option value="">Tipo...</option>
                  <option value="Estúdio">Estúdio</option>
                  <option value="Desenvolvedor">Desenvolvedor</option>
                  <option value="Outro">Outro</option>
                </select>
                <input type="text" id="la-estudio" required placeholder="Separe por vírgula" style="flex:1 1 auto; min-width:0; width:100%;" />
              </div>
            </label>
            <label class="cf-field"><span>Cidade</span><input type="text" id="la-cidade" value="Fortaleza" /></label>
            <label class="cf-field"><span>Data de lançamento</span><input type="text" id="la-data" placeholder="DD/MM/AAAA, 15 mai. 2023 ou 2024" /></label>
            <label class="cf-field">
              <span>Status</span>
              <select id="la-status">
                <option value="Lançado">Lançado</option>
                <option value="Em desenvolvimento">Em desenvolvimento</option>
                <option value="Demo">Demo</option>
              </select>
            </label>
            <label class="cf-field"><span>Contexto</span><input type="text" id="la-contexto" placeholder="Ex: Comercial, Game Jam, Edital..." /></label>
            <label class="cf-field"><span>Publicadora</span><input type="text" id="la-publicadora" placeholder="Ex: Autopublicado, QUByte..." /></label>
            <label class="cf-field"><span>Plataformas</span><input type="text" id="la-plataformas" placeholder="PC, Web, Android..." /></label>
            <label class="cf-field"><span>Gêneros</span><input type="text" id="la-generos" placeholder="Indie, Ação, Aventura..." /></label>
            <label class="cf-field"><span>Engine</span><input type="text" id="la-engine" placeholder="Unity, Godot, Unreal..." /></label>
            <label class="cf-field">
              <span>Distribuição</span>
              <select id="la-dist">
                <option value="">—</option>
                <option value="Gratuito">Gratuito</option>
                <option value="Pago">Pago</option>
                <option value="Freemium">Freemium</option>
                <option value="Open Source">Open Source</option>
              </select>
            </label>
            <label class="cf-field"><span>Temática</span><input type="text" id="la-tematica" placeholder="Cultura cearense, Folclore..." /></label>
            <label class="cf-field"><span>Idiomas</span><input type="text" id="la-idiomas" placeholder="PT-BR, EN..." /></label>
            <label class="cf-field">
              <span>Uso de IA</span>
              <select id="la-ia">
                <option value="">Não informado</option>
                <option value="NoIA">NoIA</option>
                <option value="Usa IA">Usa IA</option>
              </select>
            </label>
            <label class="cf-field cf-full"><span>URL da Capa</span><input type="url" id="la-capa" placeholder="https://..." /></label>
            <label class="cf-field"><span>Link Steam</span><input type="url" id="la-steam" /></label>
            <label class="cf-field"><span>Link Itch.io</span><input type="url" id="la-itch" /></label>
            <label class="cf-field"><span>Link Google Play</span><input type="url" id="la-gplay" /></label>
            <label class="cf-field"><span>Link Site</span><input type="url" id="la-site" /></label>
            <label class="cf-field cf-full"><span>Descrição / Sinopse</span><textarea id="la-sinopse" rows="3"></textarea></label>
            <label class="cf-field">
              <span>Validação geral (metadados)</span>
              <select id="la-validacao">
                <option value="nao_verificado">nao_verificado</option>
                <option value="parcialmente_verificado">parcialmente_verificado</option>
                <option value="verificado">verificado</option>
                <option value="divergente">divergente</option>
              </select>
            </label>
            <label class="cf-field">
              <span>Evidência territorial (metadados)</span>
              <input type="text" id="la-vinculo-evidencia" placeholder="Evidência do vínculo territorial..." />
            </label>
            <label class="cf-field cf-full">
              <span>Fontes registradas (metadados.fontes)</span>
              <textarea id="la-fontes-resumo" rows="2" readonly placeholder="Nenhuma fonte registrada"></textarea>
            </label>
          </div>
          <div class="contact-form-footer">
            <button type="submit" id="la-save-btn" class="btn-solid">Salvar</button>
            <span id="la-save-msg" class="cf-feedback" aria-live="polite"></span>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const q = (id) => document.getElementById(id);

  function openModal(jogo = null) {
    const isEdit = Boolean(jogo);
    q("la-modal-title").textContent = isEdit ? `Editar: ${jogo.titulo || "jogo"}` : "Adicionar jogo";
    q("la-import-box").hidden = isEdit;
    q("la-import-msg").textContent = "";
    q("la-save-msg").textContent = "";
    q("la-steam-in").value = "";
    q("la-itch-in").value = "";

    const links = (jogo && jogo.links) || {};
    q("la-id").value = isEdit ? jogo.id || "" : "";
    q("la-titulo").value = isEdit ? jogo.titulo || "" : "";
    q("la-autor-tipo").value = isEdit ? (jogo.autor_tipo || (links.steam ? "Estúdio" : links.itch ? "Desenvolvedor" : "")) : "";
    q("la-estudio").value = isEdit ? jogo.estudio || "" : "";
    q("la-cidade").value = isEdit ? jogo.cidade || "" : "Fortaleza";
    q("la-data").value = isEdit ? jogo.data_lancamento || (jogo.ano ? String(jogo.ano) : "") : "";
    q("la-status").value = isEdit && ["Lançado", "Em desenvolvimento", "Demo"].includes(jogo.status) ? jogo.status : "Lançado";
    q("la-contexto").value = isEdit ? jogo.contexto || "" : "";
    q("la-publicadora").value = isEdit ? jogo.publicadora || "" : "";
    q("la-plataformas").value = isEdit ? (jogo.plataformas || []).join(", ") : "PC";
    q("la-generos").value = isEdit ? (jogo.generos || []).join(", ") : "";
    q("la-engine").value = isEdit ? jogo.engine || "" : "";
    q("la-dist").value = isEdit ? jogo.distribuicao || "" : "";
    q("la-tematica").value = isEdit ? jogo.tematica || "" : "";
    q("la-idiomas").value = isEdit ? (Array.isArray(jogo.idiomas) ? jogo.idiomas.join(", ") : jogo.idiomas || "") : "";
    q("la-ia").value = isEdit ? jogo.uso_ia || "" : "";
    q("la-capa").value = isEdit ? jogo.capa || "" : "";
    q("la-steam").value = links.steam || "";
    q("la-itch").value = links.itch || "";
    q("la-gplay").value = links.google_play || "";
    q("la-site").value = links.site || "";
    q("la-sinopse").value = isEdit ? jogo.sinopse || "" : "";
    const meta = (isEdit && jogo.metadados) || {};
    q("la-validacao").value = meta.validacao_geral || (isEdit && jogo.validacao_geral) || "nao_verificado";
    q("la-vinculo-evidencia").value = (meta.vinculo_territorial && meta.vinculo_territorial.evidencia) || "";
    const fontesArr = Array.isArray(meta.fontes) ? meta.fontes : [];
    q("la-fontes-resumo").value = fontesArr.map((f) => `${f.tipo || "fonte"}: ${f.url || ""}`).join("\n");

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelectorAll("input, select, textarea").forEach((el) => {
      const sync = () => el.classList.toggle("is-filled", Boolean(String(el.value || "").trim()));
      sync();
      if (!el.dataset.laFilledWired) {
        el.dataset.laFilledWired = "1";
        el.addEventListener("input", sync);
        el.addEventListener("change", sync);
      }
    });
    q("la-titulo").focus();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest("[data-la-close]")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  q("la-add-btn").addEventListener("click", () => openModal(null));

  async function importFrom(endpoint, payload, btn) {
    const old = btn.textContent;
    btn.disabled = true;
    q("la-import-msg").textContent = "Importando...";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      gamesCache = null;
      if (data.jogo) {
        openModal(data.jogo);
        q("la-save-msg").textContent = "Importado! Revise e clique em Salvar ou feche para recarregar.";
      } else {
        location.reload();
      }
    } catch (err) {
      q("la-import-msg").textContent = `Erro: ${err.message}`;
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  q("la-steam-btn").addEventListener("click", () => {
    const v = q("la-steam-in").value.trim();
    if (v) importFrom("/api/import-steam", { steam_input: v, cidade: q("la-cidade").value.trim() || "Fortaleza" }, q("la-steam-btn"));
  });
  q("la-itch-btn").addEventListener("click", () => {
    const v = q("la-itch-in").value.trim();
    if (v) importFrom("/api/import-itch", { itch_url: v, cidade: q("la-cidade").value.trim() || "Fortaleza" }, q("la-itch-btn"));
  });

  q("la-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const splitCsv = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
    const idVal = q("la-id").value.trim();
    const payload = {
      original_id: idVal || undefined,
      titulo: q("la-titulo").value.trim(),
      autor_tipo: q("la-autor-tipo").value,
      estudio: q("la-estudio").value.trim(),
      cidade: q("la-cidade").value.trim() || "Fortaleza",
      data_lancamento: q("la-data").value.trim(),
      status: q("la-status").value,
      contexto: q("la-contexto").value.trim(),
      publicadora: q("la-publicadora").value.trim(),
      plataformas: splitCsv(q("la-plataformas").value),
      generos: splitCsv(q("la-generos").value),
      engine: q("la-engine").value.trim(),
      distribuicao: q("la-dist").value,
      tematica: q("la-tematica").value.trim(),
      idiomas: splitCsv(q("la-idiomas").value),
      uso_ia: q("la-ia").value,
      capa: q("la-capa").value.trim(),
      sinopse: q("la-sinopse").value.trim(),
      links: {
        steam: q("la-steam").value.trim(),
        itch: q("la-itch").value.trim(),
        google_play: q("la-gplay").value.trim(),
        site: q("la-site").value.trim(),
      },
      metadados_update: {
        validacao_geral: q("la-validacao").value,
        ultima_validacao: new Date().toISOString().slice(0, 10),
        vinculo_evidencia: q("la-vinculo-evidencia").value.trim(),
      },
    };
    const saveBtn = q("la-save-btn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Salvando...";
    try {
      const res = await fetch("/api/save-game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      location.reload();
    } catch (err) {
      q("la-save-msg").textContent = `Erro: ${err.message}`;
      saveBtn.disabled = false;
      saveBtn.textContent = "Salvar";
    }
  });

  async function postAction(btn, url, busyText, doneText) {
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = busyText;
    try {
      const res = await fetch(url, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
      btn.textContent = doneText;
    } catch (err) {
      console.error(err);
      btn.textContent = "[Erro]";
    } finally {
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = orig;
      }, 2400);
    }
  }

  q("la-arrec-btn").addEventListener("click", () =>
    postAction(q("la-arrec-btn"), "/api/update-arrecadacao", "[Atualizando Gamalytic...]", "[Arrecadação atualizada!]")
  );
  q("la-publish-btn").addEventListener("click", () =>
    postAction(q("la-publish-btn"), "/api/publish", "[Publicando...]", "[Publicado!]")
  );

  // Modo edição inline apenas na tabela do diretório
  function applyRowButtons() {
    if (!tbody) return;
    tbody.querySelectorAll("tr[data-jogo-id]").forEach((tr) => {
      const existingControls = tr.querySelectorAll(".la-row-ctrl");
      if (!editMode) {
        existingControls.forEach((el) => el.remove());
        return;
      }
      if (existingControls.length > 0) return;

      const jid = tr.dataset.jogoId;
      const tdJogo = tr.children[1];
      const tdLojas = tr.children[8];

      if (tdJogo) {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "row-edit-btn la-row-ctrl";
        editBtn.textContent = "[edit]";
        editBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          const map = await getGamesMap();
          const jogo = map.get(jid);
          if (jogo) openModal(jogo);
        });
        tdJogo.prepend(editBtn);
      }

      if (tdLojas) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "inline-delete-btn la-row-ctrl";
        delBtn.textContent = "[×]";
        delBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (!confirm(`Remover "${jid}"?`)) return;
          const res = await fetch("/api/inline-delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: jid }),
          });
          if (res.ok) location.reload();
        });
        tdLojas.appendChild(delBtn);
      }
    });
  }

  const editModeBtn = q("la-edit-mode");
  if (editModeBtn && tbody) {
    editModeBtn.addEventListener("click", () => {
      editMode = !editMode;
      editModeBtn.textContent = editMode ? "[modo edição: ON]" : "[modo edição: OFF]";
      editModeBtn.classList.toggle("edit-mode-active", editMode);
      applyRowButtons();
    });
    new MutationObserver(applyRowButtons).observe(tbody, { childList: true });
  }
})();
