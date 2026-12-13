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
          <div id="la-form-grid" class="contact-form-grid"></div>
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
  const laCtrl = window.JogosGameForm
    ? window.JogosGameForm.mount(q("la-form-grid"), { mode: "admin", prefix: "la" })
    : null;

  function openModal(jogo = null) {
    const isEdit = Boolean(jogo);
    q("la-modal-title").textContent = isEdit ? `Editar: ${jogo.titulo || "jogo"}` : "Adicionar jogo";
    q("la-import-box").hidden = isEdit;
    q("la-import-msg").textContent = "";
    q("la-save-msg").textContent = "";
    q("la-steam-in").value = "";
    q("la-itch-in").value = "";

    q("la-id").value = isEdit ? jogo.id || "" : "";
    if (laCtrl) laCtrl.fillFromGame(jogo || {});

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    const tituloEl = laCtrl ? laCtrl.getEl("titulo") : q("la-titulo");
    if (tituloEl) tituloEl.focus();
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
    const cid = (laCtrl?.getEl("cidade")?.value || "Fortaleza").trim() || "Fortaleza";
    if (v) importFrom("/api/import-steam", { steam_input: v, cidade: cid }, q("la-steam-btn"));
  });
  q("la-itch-btn").addEventListener("click", () => {
    const v = q("la-itch-in").value.trim();
    const cid = (laCtrl?.getEl("cidade")?.value || "Fortaleza").trim() || "Fortaleza";
    if (v) importFrom("/api/import-itch", { itch_url: v, cidade: cid }, q("la-itch-btn"));
  });

  q("la-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const idVal = q("la-id").value.trim();
    const payload = {
      original_id: idVal || undefined,
      ...(laCtrl ? laCtrl.readPayload() : {}),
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
