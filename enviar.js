(function () {
  "use strict";

  const CONTACT_EMAIL = "contato@jogoscearenses.com.br";
  const criteriaGate = document.getElementById("submit-criteria-gate");
  const confirmBtn = document.getElementById("confirm-ceara-btn");
  const form = document.getElementById("game-submit-form");
  const submitBtn = document.getElementById("game-submit-btn");
  const emailBtn = document.getElementById("game-submit-email-btn");
  const feedback = document.getElementById("game-submit-feedback");
  const copyBtn = document.getElementById("copy-email-btn");

  const submitCtrl = window.JogosGameForm
    ? window.JogosGameForm.mount(document.getElementById("submit-form-grid"), {
        mode: "submit",
        prefix: "sub",
      })
    : null;

  if (confirmBtn && criteriaGate && form) {
    confirmBtn.addEventListener("click", () => {
      criteriaGate.hidden = true;
      form.hidden = false;
    });
  }

  if (form && submitBtn && feedback) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      submitBtn.disabled = true;
      let pct = 10;
      submitBtn.textContent = `Enviando... ${pct}%`;
      const timer = setInterval(() => {
        pct = Math.min(94, pct + 2);
        submitBtn.textContent = `Enviando... ${pct}%`;
      }, 750);
      feedback.textContent = "";

      try {
        const formData = new FormData(form);
        const response = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: formData,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        feedback.textContent = "Enviado! Obrigado por contribuir.";
        form.reset();
        if (submitCtrl) submitCtrl.syncFilled();
      } catch {
        feedback.textContent =
          "Não foi possível enviar agora. Você pode mandar direto para contato@jogoscearenses.com.br.";
      } finally {
        clearInterval(timer);
        submitBtn.disabled = false;
        submitBtn.textContent = "Enviar jogo";
      }
    });
  }

  if (emailBtn && form) {
    emailBtn.addEventListener("click", () => {
      const fd = new FormData(form);
      const subject = String(fd.get("_subject") || "Novo jogo enviado - Jogos Cearenses");
      const lines = [];
      for (const [k, v] of fd.entries()) {
        if (k.startsWith("_")) continue;
        const val = String(v || "").trim();
        if (val) lines.push(`${k}: ${val}`);
      }
      const body = lines.join("\n");
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.open(gmailUrl, "_blank", "noopener,noreferrer");
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
        const original = copyBtn.textContent;
        copyBtn.textContent = "Copiado!";
        setTimeout(() => {
          copyBtn.textContent = original;
        }, 1800);
      } catch {
        copyBtn.textContent = "Selecione e copie";
        setTimeout(() => {
          copyBtn.textContent = "[copiar e-mail]";
        }, 2000);
      }
    });
  }
})();
