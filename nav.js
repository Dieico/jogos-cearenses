(function () {
  "use strict";

  const PAGES = [
    { href: "./index.html", label: "Catálogo", match: ["", "index.html"] },
    { href: "./estatisticas.html", label: "Estatísticas", match: ["estatisticas.html"] },
    { href: "./arrecadacao.html", label: "Arrecadação", match: ["arrecadacao.html"] },
    { href: "./apoie.html", label: "Apoie", match: ["apoie.html"] },
  ];

  const file = (window.location.pathname.split("/").pop() || "").toLowerCase();
  const hasAboutModal =
    ["", "index.html", "estatisticas.html", "arrecadacao.html"].includes(file) ||
    Boolean(document.getElementById("about-modal"));
  const isEnviar = file === "enviar.html";

  document.querySelectorAll("[data-site-nav]").forEach((nav) => {
    const linksHtml = PAGES.map((p) => {
      const current = p.match.includes(file);
      return `<a href="${p.href}" class="link-btn${current ? " is-current" : ""}"${current ? ' aria-current="page"' : ""}>${p.label}</a>`;
    }).join("\n");

    const aboutHtml = hasAboutModal
      ? `<button type="button" id="open-about-btn" class="link-btn">Sobre</button>`
      : `<a href="./index.html#sobre" class="link-btn">Sobre</a>`;

    const ctaHtml = `<a href="./enviar.html" class="btn-header-cta${isEnviar ? " is-current" : ""}"${isEnviar ? ' aria-current="page"' : ""}>+ Enviar jogo</a>`;

    nav.innerHTML = `${linksHtml}\n${aboutHtml}\n${ctaHtml}`;
  });
})();

(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.id = "bg-snow-canvas";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9999",
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0;
  let h = 0;
  const flakes = [];
  const COUNT = 55;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < COUNT; i++) {
    flakes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.5 + Math.random() * 2.8,
      vy: 0.45 + Math.random() * 0.95,
      vx: (Math.random() - 0.5) * 0.4,
      a: 0.35 + Math.random() * 0.45,
    });
  }

  function tick() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.y * 0.012) * 0.25;
      if (f.y > h + 6) {
        f.y = -6;
        f.x = Math.random() * w;
      }
      if (f.x > w + 6) f.x = -6;
      if (f.x < -6) f.x = w + 6;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(210, 230, 255, ${f.a})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
