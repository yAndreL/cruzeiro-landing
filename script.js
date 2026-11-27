document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Pilares do Mineirão (desenhados entre os anéis da arquibancada) */
(function drawPillars() {
  const g = document.querySelector(".stadium__art .pillars");
  if (!g) return;
  const ns = "http://www.w3.org/2000/svg";
  const cx = 300, cy = 220, n = 64;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", cx + Math.cos(a) * 250);
    line.setAttribute("y1", cy + Math.sin(a) * 178);
    line.setAttribute("x2", cx + Math.cos(a) * 290);
    line.setAttribute("y2", cy + Math.sin(a) * 210);
    g.appendChild(line);
  }
})();

/* Entrada dos elementos */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("is-in");
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 70}ms`;
  revealObserver.observe(el);
});

/* Capítulo atual: estrela ativa, rótulo e cor da barra */
const chapters = [...document.querySelectorAll(".chapter")];
const stars = [...document.querySelectorAll(".cstar")];
const labelNum = document.querySelector(".chapter-label__num");
const labelName = document.querySelector(".chapter-label__name");

function setChapter(section) {
  stars.forEach((s) => {
    const active = s.dataset.chapter === section.id;
    s.classList.toggle("is-active", active);
    if (active) s.setAttribute("aria-current", "true");
    else s.removeAttribute("aria-current");
  });
  labelNum.textContent = section.dataset.num;
  labelName.textContent = section.dataset.name;
}

/* Tema da barra fixa: olha qual seção está atrás do topo da tela */
const themed = [...document.querySelectorAll("[data-theme]")].filter((el) => !el.classList.contains("topbar"));
function updateSurface() {
  const probe = window.innerHeight * 0.5;
  let current = chapters[0];
  for (const c of chapters) {
    if (c.getBoundingClientRect().top <= probe) current = c;
  }
  setChapter(current);

  const topProbe = 40;
  const under = themed.find((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= topProbe && r.bottom > topProbe;
  });
  document.body.dataset.surface = under ? under.dataset.theme : "dark";
  document.body.classList.toggle("at-top", window.scrollY < 40);
}

let ticking = false;
window.addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { updateSurface(); ticking = false; });
}, { passive: true });
window.addEventListener("resize", updateSurface);
updateSurface();

/* Contagem dos títulos */
const countObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = Number(el.dataset.count);
    countObserver.unobserve(el);
    if (reduceMotion) return;
    const start = performance.now();
    const dur = 1100;
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(eased * target)).padStart(2, "0");
      if (p < 1) requestAnimationFrame(tick);
    };
    el.textContent = "00";
    requestAnimationFrame(tick);
  });
}, { threshold: 0.5 });

document.querySelectorAll("[data-count]").forEach((el) => countObserver.observe(el));
