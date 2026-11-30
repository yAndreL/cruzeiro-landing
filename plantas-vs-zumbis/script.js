/* Última Fileira — movimento: Playful (back.out nas entradas, scrub suave na rolagem) */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- texto: manifesto palavra a palavra ---------- */
  const mt = $('[data-words]');
  mt.innerHTML = mt.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');

  /* títulos: cada palavra sobe de dentro de uma máscara */
  $$('[data-reveal]').forEach((el) => {
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const wr = document.createElement('span');
          wr.className = 'wr';
          wr.innerHTML = `<span>${part}</span>`;
          frag.append(wr);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.tagName !== 'BR') {
        const wr = document.createElement('span');
        wr.className = 'wr';
        const inner = document.createElement('span');
        node.replaceWith(wr);
        inner.append(node);
        wr.append(inner);
      }
    });
  });

  /* ---------- contador de sóis (funciona com ou sem movimento) ---------- */
  let suns = 50;
  let pepperUnlocked = false;
  const sunNav = $('.nav__sun');
  const sunCount = $('#sunCount');
  const sunBtn = $('#sunBtn');
  const sunMsg = $('#sunMsg');

  function addSuns(n) {
    suns += n;
    sunCount.textContent = suns;
    sunNav.classList.remove('is-bump');
    void sunNav.offsetWidth;
    sunNav.classList.add('is-bump');
    if (suns >= 150 && !pepperUnlocked) {
      pepperUnlocked = true;
      sunMsg.textContent = `${suns} sóis! Já dá pra plantar uma Pimenta Pavio. Boa sorte lá fora.`;
      sunBtn.textContent = 'Mais um sol';
    } else if (!pepperUnlocked) {
      sunMsg.textContent = `Faltam ${150 - suns} sóis para uma Pimenta Pavio.`;
    }
  }

  sunBtn.addEventListener('click', () => {
    if (reduce || !window.gsap) { addSuns(25); return; }
    const b = sunBtn.getBoundingClientRect();
    const t = $('svg', sunNav).getBoundingClientRect();
    const s = document.createElement('div');
    s.className = 'flying-sun';
    document.body.append(s);
    const sx = b.left + b.width / 2 + gsap.utils.random(-140, 140) - 17;
    const sy = b.top + gsap.utils.random(-110, -40) - 17;
    gsap.set(s, { left: 0, top: 0, x: sx, y: sy, scale: 0 });
    gsap.timeline({ onComplete() { s.remove(); addSuns(25); } })
      .to(s, { scale: 1.25, duration: 0.28, ease: 'back.out(3)' })
      .to(s, { x: t.left + t.width / 2 - 17, duration: 0.75, ease: 'power2.inOut' }, '+=0.05')
      .to(s, { y: t.top + t.height / 2 - 17, duration: 0.75, ease: 'back.in(1.6)' }, '<')
      .to(s, { scale: 0.45, duration: 0.75, ease: 'power1.in' }, '<');
  });

  /* ---------- imagens (reais ou provisórias) ---------- */
  const ready = Promise.all([...$$('.slot').map(Art.mount), document.fonts ? document.fonts.ready : null]);

  if (reduce || !window.gsap) {
    $$('.lanes__svg path, .scribble path, .cta__rays path').forEach((p) => (p.style.strokeDashoffset = 0));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* rolagem suave (como nas referências) */
  const lenis = new Lenis({ lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    lenis.scrollTo(a.getAttribute('href'), { duration: 1.6 });
  }));

  ready.then(init);

  function init() {
    const mobile = matchMedia('(max-width: 760px)').matches;

    /* 1. HERO — a imagem cresce até ocupar a tela */
    gsap.set('.hero__caption', { y: 40 });
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 1 } })
      .fromTo('.hero__media',
        { clipPath: mobile ? 'inset(30% 14% 30% 14% round 22px)' : 'inset(24% 33% 24% 33% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 0)
      .fromTo('.hero__media .slot__media', { scale: 1.35 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
      .to('.hero__l1', { xPercent: mobile ? -40 : -110, yPercent: mobile ? -120 : 0, ease: 'power2.in', duration: 0.75 }, 0)
      .to('.hero__l2', { xPercent: mobile ? 40 : 110, yPercent: mobile ? 120 : 0, ease: 'power2.in', duration: 0.75 }, 0)
      .to(['.hero__kicker', '.hero__hint'], { opacity: 0, y: -24, duration: 0.2 }, 0)
      .to('.hero__caption', { opacity: 1, y: 0, duration: 0.25, ease: 'back.out(1.7)' }, 0.85)
      .to({}, { duration: 0.35 });

    /* 2. MANIFESTO — palavras acendem conforme leitura */
    gsap.to('.manifesto__text .w', {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: '.manifesto__text', start: 'top 78%', end: 'bottom 50%', scrub: true },
    });

    /* trepadeiras desenhadas pela rolagem */
    $$('.vine').forEach(buildVine);

    /* títulos */
    $$('[data-reveal]').forEach((el) => {
      gsap.from($$('.wr > span', el), {
        yPercent: 110, rotate: 4, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 82%', once: true },
      });
    });

    /* rabisco sob "segura a linha" */
    gsap.to('.scribble path', {
      strokeDashoffset: 0, duration: 0.9, ease: 'power2.out', delay: 0.5,
      scrollTrigger: { trigger: '.defenders', start: 'top 60%', once: true },
    });

    /* 3. DEFENSORES — vertical vira horizontal */
    const sec = $('.defenders');
    const track = $('.defenders__track');
    const dist = () => track.scrollWidth - innerWidth;
    const sizeDefenders = () => (sec.style.height = `${dist() + innerHeight * 1.15}px`);
    sizeDefenders();
    ScrollTrigger.addEventListener('refreshInit', sizeDefenders);
    const sway = gsap.quickTo('.card', 'rotation', { duration: 0.6, ease: 'power3' });
    const htl = gsap.timeline({
      scrollTrigger: {
        trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true,
        onUpdate: (self) => sway(gsap.utils.clamp(-5, 5, self.getVelocity() / -350)),
        onScrubComplete: () => sway(0),
      },
    });
    htl.to({}, { duration: 0.08 })
      .to(track, { x: () => -dist(), ease: 'none', duration: 1 }, 0.08)
      .to('.defenders__progress i', { scaleX: 1, ease: 'none', duration: 1 }, 0.08);
    $$('.card__img .slot__media').forEach((m) => htl.fromTo(m, { xPercent: -6 }, { xPercent: 6, ease: 'none', duration: 1 }, 0.08));

    /* 4. LINHAS — disparos atravessam as fileiras */
    const paths = $$('.lanes__svg path');
    const peas = $$('.lanes__peas i');
    const hits = $$('.lanes__hits b');
    const ltl = gsap.timeline({ scrollTrigger: { trigger: '.lanes', start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
    ltl.from('.lanes__copy', { opacity: 0, y: 30, duration: 0.1, ease: 'back.out(1.7)' }, 0);
    const starts = [0.05, 0.3, 0.15, 0.4, 0.22];
    paths.forEach((p, i) => {
      const len = p.getTotalLength();
      const end = p.getPointAtLength(len);
      Object.assign(hits[i].style, { left: `${end.x / 16}%`, top: `${end.y / 9}%` });
      const st = { t: 0 };
      ltl.to(st, {
        t: 1, duration: 0.45, ease: 'power1.in',
        onUpdate() {
          p.style.strokeDashoffset = 1 - st.t;
          const pt = p.getPointAtLength(len * st.t);
          peas[i].style.left = `${pt.x / 16}%`;
          peas[i].style.top = `${pt.y / 9}%`;
          peas[i].style.opacity = st.t > 0.001 && st.t < 0.999 ? 1 : 0;
        },
      }, starts[i]);
      ltl.fromTo(hits[i], { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1.3, duration: 0.06, ease: 'back.out(2)' }, starts[i] + 0.45)
        .to(hits[i], { opacity: 0, scale: 1.8, duration: 0.06, ease: 'power1.in' }, starts[i] + 0.52);
    });

    /* 5. HORDA — vem de longe até encostar na tela */
    const meters = $('#meters');
    const dist2 = { m: 40 };
    gsap.timeline({ scrollTrigger: { trigger: '.horde', start: 'top top', end: 'bottom bottom', scrub: 1 } })
      .fromTo('.horde__media',
        { scale: 0.32, filter: 'blur(6px) brightness(0.45)', borderRadius: 30 },
        { scale: 1.3, filter: 'blur(0px) brightness(1)', borderRadius: 0, ease: 'power2.in', duration: 1 }, 0)
      .to('.horde__media', { y: -10, repeat: 11, yoyo: true, ease: 'sine.inOut', duration: 1 / 12 }, 0)
      .to('.horde__fog--back', { xPercent: -10, ease: 'none', duration: 1 }, 0)
      .to('.horde__fog--front', { xPercent: 12, scale: 1.3, ease: 'none', duration: 1 }, 0)
      .to(dist2, { m: 0, ease: 'power2.in', duration: 0.88, onUpdate: () => (meters.textContent = Math.round(dist2.m)) }, 0)
      .to('.horde__copy', { opacity: 0, y: -40, duration: 0.15 }, 0.55)
      .to('.horde__meter', { opacity: 0, duration: 0.08 }, 0.9)
      .to('.horde__now', { opacity: 1, scale: 1, duration: 0.1, ease: 'back.out(2.5)' }, 0.88)
      .to('.horde__pin', { x: 6, repeat: 5, yoyo: true, duration: 0.01, ease: 'none' }, 0.9);

    /* 6. DIA & NOITE — a noite se abre a partir da lua */
    gsap.timeline({ scrollTrigger: { trigger: '.daynight', start: 'top top', end: 'bottom bottom', scrub: 1 } })
      .fromTo('.daynight__layer:first-child .slot__media', { scale: 1.08 }, { scale: 1, ease: 'none', duration: 1 }, 0)
      .fromTo('.daynight__night', { clipPath: 'circle(0% at 82% 11%)' }, { clipPath: 'circle(150% at 82% 11%)', ease: 'power2.inOut', duration: 0.75 }, 0.12)
      .to('.daynight__t--day', { opacity: 0, y: -30, duration: 0.15 }, 0.35)
      .to('.daynight__copy .label', { color: '#ffd23f', duration: 0.15 }, 0.4)
      .fromTo('.daynight__t--night', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.2, ease: 'back.out(1.7)' }, 0.5);

    /* 7. CTA — raios desenham em volta do botão */
    gsap.to('.cta__rays path', {
      strokeDashoffset: 0, duration: 0.6, ease: 'power2.out', stagger: 0.05,
      scrollTrigger: { trigger: '.cta__action', start: 'top 80%', once: true },
    });
    gsap.from('.btn', {
      scale: 0.6, opacity: 0, duration: 0.5, ease: 'back.out(2.2)',
      scrollTrigger: { trigger: '.cta__action', start: 'top 85%', once: true },
    });

    ScrollTrigger.refresh();
  }

  /* trepadeira: caule ondulado + folhas que brotam quando o caule passa */
  function buildVine(svg) {
    const NS = 'http://www.w3.org/2000/svg';
    const stem = $('.vine__stem', svg);
    const g = $('.vine__leaves', svg);
    const isLast = !svg.parentElement.nextElementSibling || svg.parentElement.nextElementSibling.tagName === 'SCRIPT';
    let tl;

    function draw() {
      if (tl) { tl.scrollTrigger.kill(); tl.kill(); }
      g.replaceChildren();
      // viewBox = tamanho real em pixels: nada é esticado
      const W = 90, H = Math.max(200, svg.clientHeight), mid = W / 2;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMin meet');

      const pts = [];
      const step = 90;
      for (let y = 0; y <= H; y += step) pts.push([mid + Math.sin(y / 230) * 22, y]);

      // Catmull-Rom → curvas cúbicas: caule contínuo, sem quinas
      let d = `M${pts[0][0].toFixed(1)} ${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1]}`;
      }
      stem.setAttribute('d', d);
      const len = stem.getTotalLength();
      stem.style.strokeDasharray = len;
      stem.style.strokeDashoffset = len;

      // folhas presas ao caule, alternando os lados, saindo para cima
      const leaves = [];
      for (let at = 160, side = 1; at < len - 40; at += 190, side *= -1) {
        const p = stem.getPointAtLength(at);
        const k = side;
        const leaf = document.createElementNS(NS, 'path');
        leaf.setAttribute('d', `M${p.x} ${p.y} c${k * 8} -14 ${k * 26} -18 ${k * 34} -12 c${k * -6} 12 ${k * -22} 18 ${k * -34} 12z`);
        g.append(leaf);
        gsap.set(leaf, { svgOrigin: `${p.x} ${p.y}`, scale: 0 });
        leaves.push([leaf, at / len]);
      }

      tl = gsap.timeline({
        scrollTrigger: {
          trigger: svg.parentElement, start: 'top 70%', end: isLast ? 'bottom bottom' : 'bottom 55%', scrub: 0.8,
        },
      });
      tl.to(stem, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0);
      leaves.forEach(([leaf, at]) => tl.to(leaf, { scale: 1, duration: 0.05, ease: 'back.out(3)' }, at));
    }

    draw();
    let lastH = svg.clientHeight;
    ScrollTrigger.addEventListener('refreshInit', () => {
      if (svg.clientHeight !== lastH) { lastH = svg.clientHeight; draw(); }
    });
  }
})();
