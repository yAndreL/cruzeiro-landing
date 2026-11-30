/* Ilustrações provisórias desenhadas em canvas.
   Cada .slot tenta carregar a imagem real de data-src (pasta assets/).
   Se o arquivo ainda não existir, desenha a cena data-art aqui.
   Assim que as imagens geradas forem salvas em assets/, elas substituem estes desenhos sozinhas. */
window.Art = (() => {
  const TAU = Math.PI * 2;
  let grainCanvas;

  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function grain(ctx, w, h, a = 1) {
    if (!grainCanvas) {
      grainCanvas = document.createElement('canvas');
      grainCanvas.width = grainCanvas.height = 180;
      const g = grainCanvas.getContext('2d');
      const d = g.createImageData(180, 180);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = Math.random() * 255;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
        d.data[i + 3] = Math.random() * 34;
      }
      g.putImageData(d, 0, 0);
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(grainCanvas, 'repeat');
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function vgrad(ctx, w, h, stops, y0 = 0, y1 = h) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function glow(ctx, x, y, r, color, a = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function ellipse(ctx, x, y, rx, ry, rot, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function rr(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function hills(ctx, w, h, y, amp, color, seed) {
    const r = rng(seed);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, y - r() * amp);
    const n = 5;
    for (let i = 1; i <= n; i++) {
      const x = (w * i) / n;
      ctx.quadraticCurveTo(x - w / n / 2, y - amp - r() * amp, x, y - r() * amp);
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }

  /* gramado quadriculado em perspectiva, 5 fileiras */
  function lawn(ctx, w, h, top, cA, cB, flat = false) {
    const rows = 5, cols = 9;
    const vx = w / 2, vy = top - (h - top) * 1.6;
    const rowY = (i) => flat ? top + ((h - top) * i) / rows : top + (h - top) * Math.pow(i / rows, 1.25);
    const colX = (j, y) => {
      const xb = -w * 0.35 + (j * w * 1.7) / cols;
      return flat ? (j * w) / cols : vx + (xb - vx) * ((y - vy) / (h - vy));
    };
    for (let i = 0; i < rows; i++) {
      const y0 = rowY(i), y1 = rowY(i + 1);
      for (let j = 0; j < cols; j++) {
        ctx.beginPath();
        ctx.moveTo(colX(j, y0), y0);
        ctx.lineTo(colX(j + 1, y0), y0);
        ctx.lineTo(colX(j + 1, y1), y1);
        ctx.lineTo(colX(j, y1), y1);
        ctx.closePath();
        ctx.fillStyle = (i + j) % 2 ? cA : cB;
        ctx.fill();
      }
    }
    return rowY;
  }

  function house(ctx, x, ground, s, lit) {
    const bw = 2.6 * s, bh = 1.7 * s;
    rr(ctx, x + bw * 0.62, ground - bh - 1.25 * s, 0.28 * s, 0.7 * s, 4, '#3a2a2a');
    rr(ctx, x, ground - bh, bw, bh, 6, lit ? '#3c3346' : '#e9dcc3');
    ctx.beginPath();
    ctx.moveTo(x - 0.25 * s, ground - bh + 4);
    ctx.lineTo(x + bw / 2, ground - bh - 1.1 * s);
    ctx.lineTo(x + bw + 0.25 * s, ground - bh + 4);
    ctx.closePath();
    ctx.fillStyle = lit ? '#2a1f2b' : '#b8462e';
    ctx.fill();
    const win = lit ? '#ffcf5a' : '#9cc9e8';
    [[0.25, 0.3], [1.95, 0.3]].forEach(([wx, wy]) => {
      if (lit) glow(ctx, x + (wx + 0.2) * s, ground - bh + (wy + 0.2) * s, 0.9 * s, 'rgba(255,190,80,.55)');
      rr(ctx, x + wx * s, ground - bh + wy * s, 0.42 * s, 0.42 * s, 3, win);
    });
    rr(ctx, x + 1.1 * s, ground - 0.95 * s, 0.42 * s, 0.95 * s, 3, lit ? '#1b1418' : '#6a3d2a');
  }

  /* ---------- personagens (s = altura aproximada em px) ---------- */
  function eyes(ctx, cx, cy, s, gap = 0.12, r = 0.055, look = -0.3) {
    [-1, 1].forEach((k) => {
      circle(ctx, cx + k * gap * s, cy, r * s, '#fff');
      circle(ctx, cx + k * gap * s + look * r * s, cy + 0.01 * s, r * 0.55 * s, '#121212');
    });
  }

  function shadow(ctx, cx, gy, s) {
    ellipse(ctx, cx, gy, 0.32 * s, 0.05 * s, 0, 'rgba(0,0,0,.28)');
  }

  function pot(ctx, cx, gy, s) {
    ctx.beginPath();
    ctx.moveTo(cx - 0.2 * s, gy - 0.2 * s);
    ctx.lineTo(cx + 0.2 * s, gy - 0.2 * s);
    ctx.lineTo(cx + 0.15 * s, gy);
    ctx.lineTo(cx - 0.15 * s, gy);
    ctx.closePath();
    ctx.fillStyle = '#c4622d';
    ctx.fill();
    rr(ctx, cx - 0.23 * s, gy - 0.24 * s, 0.46 * s, 0.07 * s, 4, '#d8733a');
  }

  const characters = {
    cactus(ctx, cx, gy, s) {
      shadow(ctx, cx, gy, s);
      const top = gy - 0.95 * s;
      rr(ctx, cx - 0.42 * s, gy - 0.66 * s, 0.14 * s, 0.32 * s, 0.07 * s, '#3f9a45');
      rr(ctx, cx - 0.42 * s, gy - 0.44 * s, 0.26 * s, 0.11 * s, 0.05 * s, '#3f9a45');
      rr(ctx, cx + 0.28 * s, gy - 0.78 * s, 0.14 * s, 0.3 * s, 0.07 * s, '#3f9a45');
      rr(ctx, cx + 0.14 * s, gy - 0.56 * s, 0.28 * s, 0.11 * s, 0.05 * s, '#3f9a45');
      rr(ctx, cx - 0.17 * s, top, 0.34 * s, 0.8 * s, 0.17 * s, '#4cb050');
      ctx.strokeStyle = 'rgba(20,70,30,.45)';
      ctx.lineWidth = 0.012 * s;
      [-0.07, 0.07].forEach((o) => { ctx.beginPath(); ctx.moveTo(cx + o * s, top + 0.1 * s); ctx.lineTo(cx + o * s, gy - 0.25 * s); ctx.stroke(); });
      ctx.strokeStyle = '#f5ecd2';
      ctx.lineWidth = 0.008 * s;
      const r = rng(7);
      for (let i = 0; i < 22; i++) {
        const x = cx + (r() - 0.5) * 0.3 * s, y = top + 0.05 * s + r() * 0.6 * s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 0.05 * s, y - 0.035 * s); ctx.stroke();
      }
      eyes(ctx, cx, top + 0.2 * s, s, 0.07, 0.045, 0.4);
      ctx.fillStyle = '#123';
      rr(ctx, cx - 0.05 * s, top + 0.3 * s, 0.1 * s, 0.015 * s, 2, '#173d1d');
      pot(ctx, cx, gy, s);
    },
    sunflower(ctx, cx, gy, s) {
      shadow(ctx, cx, gy, s);
      ctx.strokeStyle = '#3f8f3a';
      ctx.lineWidth = 0.05 * s;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, gy - 0.15 * s); ctx.quadraticCurveTo(cx + 0.06 * s, gy - 0.45 * s, cx, gy - 0.66 * s); ctx.stroke();
      ellipse(ctx, cx - 0.13 * s, gy - 0.34 * s, 0.13 * s, 0.05 * s, 0.5, '#58ad45');
      ellipse(ctx, cx + 0.14 * s, gy - 0.42 * s, 0.13 * s, 0.05 * s, -0.5, '#58ad45');
      const hy = gy - 0.72 * s;
      glow(ctx, cx, hy, 0.55 * s, 'rgba(255,214,80,.45)');
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        ellipse(ctx, cx + Math.cos(a) * 0.2 * s, hy + Math.sin(a) * 0.2 * s, 0.1 * s, 0.045 * s, a, i % 2 ? '#ffc928' : '#ffd84d');
      }
      circle(ctx, cx, hy, 0.16 * s, '#8a4b1f');
      circle(ctx, cx, hy, 0.13 * s, '#a65d27');
      eyes(ctx, cx, hy - 0.02 * s, s, 0.055, 0.035, 0);
      ctx.strokeStyle = '#3b1d0c'; ctx.lineWidth = 0.012 * s;
      ctx.beginPath(); ctx.arc(cx, hy + 0.03 * s, 0.05 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      pot(ctx, cx, gy, s);
    },
    pumpkin(ctx, cx, gy, s) {
      shadow(ctx, cx, gy, s);
      const cy = gy - 0.3 * s;
      [[-0.22, 0.2], [0.22, 0.2], [-0.12, 0.24], [0.12, 0.24], [0, 0.26]].forEach(([o, rx], i) =>
        ellipse(ctx, cx + o * s, cy, rx * s, 0.3 * s, 0, ['#d9631c', '#d9631c', '#eb7a24', '#eb7a24', '#f48a2c'][i]));
      rr(ctx, cx - 0.03 * s, cy - 0.38 * s, 0.06 * s, 0.12 * s, 4, '#4d6b2a');
      glow(ctx, cx, cy, 0.3 * s, 'rgba(255,230,120,.5)');
      ctx.fillStyle = '#ffe27a';
      [-1, 1].forEach((k) => {
        ctx.beginPath();
        ctx.moveTo(cx + k * 0.06 * s, cy - 0.04 * s);
        ctx.lineTo(cx + k * 0.17 * s, cy - 0.04 * s);
        ctx.lineTo(cx + k * 0.115 * s, cy - 0.14 * s);
        ctx.closePath(); ctx.fill();
      });
      ctx.beginPath();
      ctx.moveTo(cx - 0.17 * s, cy + 0.06 * s);
      for (let i = 0; i <= 6; i++) ctx.lineTo(cx - 0.17 * s + (i * 0.34 * s) / 6, cy + (i % 2 ? 0.1 : 0.16) * s);
      ctx.quadraticCurveTo(cx, cy + 0.26 * s, cx - 0.17 * s, cy + 0.06 * s);
      ctx.fill();
    },
    pepper(ctx, cx, gy, s) {
      shadow(ctx, cx, gy, s);
      const top = gy - 0.85 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 0.16 * s, top + 0.12 * s);
      ctx.bezierCurveTo(cx - 0.26 * s, top + 0.5 * s, cx - 0.1 * s, gy - 0.05 * s, cx + 0.04 * s, gy - 0.02 * s);
      ctx.bezierCurveTo(cx + 0.18 * s, gy - 0.2 * s, cx + 0.24 * s, top + 0.4 * s, cx + 0.16 * s, top + 0.12 * s);
      ctx.closePath();
      ctx.fillStyle = '#d7262e'; ctx.fill();
      ellipse(ctx, cx - 0.06 * s, top + 0.3 * s, 0.03 * s, 0.12 * s, 0.1, 'rgba(255,255,255,.25)');
      rr(ctx, cx - 0.17 * s, top + 0.04 * s, 0.34 * s, 0.1 * s, 0.05 * s, '#3f8f3a');
      ctx.strokeStyle = '#3d2a1a'; ctx.lineWidth = 0.02 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, top + 0.05 * s); ctx.quadraticCurveTo(cx + 0.1 * s, top - 0.12 * s, cx + 0.04 * s, top - 0.2 * s); ctx.stroke();
      glow(ctx, cx + 0.04 * s, top - 0.22 * s, 0.14 * s, 'rgba(255,200,60,.95)');
      circle(ctx, cx + 0.04 * s, top - 0.22 * s, 0.025 * s, '#fff6c8');
      eyes(ctx, cx, top + 0.3 * s, s, 0.065, 0.04, -0.2);
      ctx.strokeStyle = '#3a0a0c'; ctx.lineWidth = 0.02 * s;
      [-1, 1].forEach((k) => { ctx.beginPath(); ctx.moveTo(cx + k * 0.12 * s, top + 0.21 * s); ctx.lineTo(cx + k * 0.02 * s, top + 0.25 * s); ctx.stroke(); });
    },
    mushroom(ctx, cx, gy, s) {
      shadow(ctx, cx, gy, s);
      rr(ctx, cx - 0.12 * s, gy - 0.45 * s, 0.24 * s, 0.45 * s, 0.1 * s, '#efe3cf');
      ctx.beginPath();
      ctx.ellipse(cx, gy - 0.45 * s, 0.34 * s, 0.32 * s, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#7b4ec7'; ctx.fill();
      glow(ctx, cx, gy - 0.6 * s, 0.5 * s, 'rgba(170,120,255,.35)');
      [[-0.18, -0.55, 0.06], [0.05, -0.68, 0.05], [0.2, -0.52, 0.045], [-0.03, -0.52, 0.035]].forEach(([x, y, r]) => circle(ctx, cx + x * s, gy + y * s, r * s, '#cdb6f5'));
      ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 0.014 * s; ctx.lineCap = 'round';
      [-1, 1].forEach((k) => { ctx.beginPath(); ctx.arc(cx + k * 0.05 * s, gy - 0.3 * s, 0.03 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); });
      ctx.fillStyle = 'rgba(244,236,216,.8)';
      ctx.font = `700 ${0.09 * s}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText('z', cx + 0.22 * s, gy - 0.82 * s);
      ctx.font = `700 ${0.06 * s}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText('z', cx + 0.3 * s, gy - 0.92 * s);
    },
    zombie(ctx, cx, gy, s, tint = 1) {
      const c = (hex) => tint === 1 ? hex : shade(hex, tint);
      shadow(ctx, cx, gy, s);
      rr(ctx, cx - 0.1 * s, gy - 0.42 * s, 0.08 * s, 0.42 * s, 3, c('#3b3f58'));
      rr(ctx, cx + 0.03 * s, gy - 0.42 * s, 0.08 * s, 0.4 * s, 3, c('#353850'));
      rr(ctx, cx - 0.16 * s, gy - 0.82 * s, 0.32 * s, 0.44 * s, 0.05 * s, c('#6b5a49'));
      ctx.beginPath();
      ctx.moveTo(cx - 0.02 * s, gy - 0.8 * s); ctx.lineTo(cx + 0.03 * s, gy - 0.8 * s); ctx.lineTo(cx + 0.02 * s, gy - 0.55 * s); ctx.lineTo(cx - 0.02 * s, gy - 0.58 * s);
      ctx.fillStyle = c('#a8262c'); ctx.fill();
      rr(ctx, cx - 0.5 * s, gy - 0.76 * s, 0.4 * s, 0.07 * s, 0.03 * s, c('#6b5a49'));
      rr(ctx, cx - 0.46 * s, gy - 0.64 * s, 0.36 * s, 0.07 * s, 0.03 * s, c('#5d4e40'));
      circle(ctx, cx - 0.5 * s, gy - 0.725 * s, 0.035 * s, c('#9bb57a'));
      circle(ctx, cx - 0.46 * s, gy - 0.605 * s, 0.035 * s, c('#9bb57a'));
      ellipse(ctx, cx, gy - 0.95 * s, 0.13 * s, 0.15 * s, 0.1, c('#9bb57a'));
      ctx.strokeStyle = c('#2c2a22'); ctx.lineWidth = 0.02 * s;
      ctx.beginPath(); ctx.moveTo(cx - 0.02 * s, gy - 1.09 * s); ctx.lineTo(cx + 0.03 * s, gy - 1.14 * s); ctx.stroke();
      if (tint > 0.5) {
        circle(ctx, cx - 0.05 * s, gy - 0.98 * s, 0.04 * s, '#f4f0dc');
        circle(ctx, cx + 0.04 * s, gy - 0.97 * s, 0.025 * s, '#f4f0dc');
        circle(ctx, cx - 0.06 * s, gy - 0.98 * s, 0.015 * s, '#111');
        circle(ctx, cx + 0.035 * s, gy - 0.97 * s, 0.01 * s, '#111');
        rr(ctx, cx - 0.06 * s, gy - 0.9 * s, 0.09 * s, 0.03 * s, 2, '#2a2018');
      }
    },
  };

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.round(v * k + 18 * (1 - k));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  /* ---------- cenas ---------- */
  const plantBg = {
    sunflower: ['#ffe9a8', '#f6b93b'],
    cactus: ['#d7f0b8', '#6fbf3a'],
    pumpkin: ['#ffd7b0', '#e8742a'],
    pepper: ['#ffc6b8', '#d7362e'],
    mushroom: ['#d9c9ff', '#5c3aa8'],
  };

  function yard(ctx, w, h, night) {
    if (night) {
      vgrad(ctx, w, h, [[0, '#0b1020'], [0.45, '#1c2340'], [0.6, '#24304a']]);
      for (let i = 0, r = rng(3); i < 90; i++) circle(ctx, r() * w, r() * h * 0.45, r() * 1.6 + 0.4, 'rgba(255,255,240,.8)');
      glow(ctx, w * 0.76, h * 0.2, h * 0.35, 'rgba(200,220,255,.35)');
      circle(ctx, w * 0.76, h * 0.2, h * 0.07, '#f3f0dc');
    } else {
      vgrad(ctx, w, h, [[0, '#6cc3f0'], [0.5, '#bfe8ff'], [0.6, '#e8f7ff']]);
      glow(ctx, w * 0.76, h * 0.2, h * 0.45, 'rgba(255,230,120,.8)');
      circle(ctx, w * 0.76, h * 0.2, h * 0.08, '#fff3b0');
      [[0.2, 0.15], [0.48, 0.1], [0.9, 0.32]].forEach(([x, y]) => {
        [[0, 0, 0.06], [0.05, -0.02, 0.07], [0.1, 0, 0.055]].forEach(([dx, dy, r]) => circle(ctx, (x + dx) * w, (y + dy) * h, r * h, 'rgba(255,255,255,.9)'));
      });
    }
    hills(ctx, w, h, h * 0.5, h * 0.06, night ? '#141d2a' : '#8cc06a', 11);
    const top = h * 0.55;
    const rowY = lawn(ctx, w, h, top, night ? '#1d3a26' : '#6fbf3a', night ? '#173020' : '#5fae31');
    house(ctx, w * 0.02, top + 4, h * 0.11, night);
    const plants = ['sunflower', 'cactus', 'pumpkin', 'cactus', 'mushroom'];
    for (let i = 0; i < 5; i++) {
      const y = (rowY(i) + rowY(i + 1)) / 2 + (rowY(i + 1) - rowY(i)) * 0.35;
      const s = (rowY(i + 1) - rowY(i)) * 1.25;
      characters[plants[i]](ctx, w * 0.3, y, s);
      if (i % 2 === 0) characters.sunflower(ctx, w * 0.2, y, s * 0.9);
      if (night && i !== 2) characters.zombie(ctx, w * (0.78 + (i % 2) * 0.08), y, s * 1.3);
    }
    if (night) vgrad(ctx, w, h, [[0, 'rgba(10,20,40,0)'], [1, 'rgba(10,20,40,.45)']]);
  }

  const scenes = {
    house(ctx, w, h) {
      vgrad(ctx, w, h, [[0, '#1d1638'], [0.32, '#6b2f5e'], [0.5, '#ff7a3d'], [0.6, '#ffc36b']]);
      glow(ctx, w * 0.5, h * 0.56, h * 0.6, 'rgba(255,170,80,.9)');
      circle(ctx, w * 0.5, h * 0.57, h * 0.12, '#ffd27a');
      hills(ctx, w, h, h * 0.56, h * 0.08, '#40214a', 4);
      hills(ctx, w, h, h * 0.62, h * 0.05, '#2c1c34', 9);
      const top = h * 0.64;
      const rowY = lawn(ctx, w, h, top, '#3f7a2c', '#356a25');
      house(ctx, w * 0.5 - h * 0.17, top + 6, h * 0.13, true);
      [0.16, 0.3, 0.7, 0.84].forEach((x, i) => {
        const y = (rowY(2) + rowY(3)) / 2 + (i % 2) * (rowY(3) - rowY(2));
        characters[i % 2 ? 'cactus' : 'sunflower'](ctx, w * x, y, h * 0.16);
      });
      vgrad(ctx, w, h, [[0, 'rgba(15,10,30,.35)'], [0.4, 'rgba(15,10,30,0)'], [1, 'rgba(10,15,10,.55)']]);
      grain(ctx, w, h);
    },
    plant(ctx, w, h, kind) {
      const [a, b] = plantBg[kind];
      const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.75);
      g.addColorStop(0, a); g.addColorStop(1, b);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.globalAlpha = 0.12;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(w / 2, h * 0.5, (i + 1) * Math.max(w, h) * 0.07, 0, TAU); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.restore();
      const s = Math.min(w * 0.95, h * 0.72);
      characters[kind](ctx, w / 2, h * 0.84, s);
      grain(ctx, w, h);
    },
    lawn(ctx, w, h) {
      vgrad(ctx, w, h, [[0, '#0c1410'], [1, '#132018']]);
      lawn(ctx, w, h, h * 0.22, '#1f4a29', '#1a3f23', true);
      vgrad(ctx, w, h, [[0, 'rgba(8,14,10,.7)'], [0.25, 'rgba(8,14,10,0)'], [1, 'rgba(8,14,10,.35)']]);
      grain(ctx, w, h);
    },
    horde(ctx, w, h) {
      vgrad(ctx, w, h, [[0, '#070b09'], [0.55, '#1a2a1d'], [1, '#0d140f']]);
      glow(ctx, w * 0.5, h * 0.25, h * 0.6, 'rgba(190,230,160,.25)');
      circle(ctx, w * 0.5, h * 0.22, h * 0.09, '#e7f0d0');
      hills(ctx, w, h, h * 0.62, h * 0.05, '#0f1a12', 2);
      const rows = [
        { n: 9, y: 0.66, s: 0.16, t: 0.25 },
        { n: 7, y: 0.76, s: 0.24, t: 0.45 },
        { n: 5, y: 0.9, s: 0.36, t: 0.7 },
        { n: 3, y: 1.08, s: 0.55, t: 1 },
      ];
      const r = rng(21);
      rows.forEach((row) => {
        for (let i = 0; i < row.n; i++) {
          const x = w * ((i + 0.5) / row.n) + (r() - 0.5) * w * 0.05;
          characters.zombie(ctx, x, h * row.y, h * row.s, row.t);
        }
        glow(ctx, w * 0.5, h * row.y, w * 0.6, 'rgba(140,170,140,.12)');
      });
      vgrad(ctx, w, h, [[0, 'rgba(5,8,6,.2)'], [1, 'rgba(5,8,6,.6)']]);
      grain(ctx, w, h);
    },
    day(ctx, w, h) { yard(ctx, w, h, false); grain(ctx, w, h, 0.7); },
    night(ctx, w, h) { yard(ctx, w, h, true); grain(ctx, w, h); },
  };

  function paint(canvas, art) {
    // clientWidth ignora transform: scale, então a arte não fica pequena quando o slot começa encolhido
    const rect = { width: canvas.clientWidth, height: canvas.clientHeight };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(rect.width * dpr));
    const h = Math.max(2, Math.round(rect.height * dpr));
    if (canvas.width === w && canvas.height === h && canvas.dataset.painted) return;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    const [name, arg] = art.split(':');
    if (name === 'plant') scenes.plant(ctx, w, h, arg);
    else scenes[name](ctx, w, h);
    canvas.dataset.painted = '1';
  }

  /* carrega imagem real ou cai para a ilustração provisória */
  function mount(slot) {
    return new Promise((resolve) => {
      const img = new Image();
      img.alt = slot.dataset.alt || '';
      img.decoding = 'async';
      img.className = 'slot__media';
      img.onload = () => { slot.appendChild(img); resolve(); };
      img.onerror = () => {
        const c = document.createElement('canvas');
        c.className = 'slot__media';
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', slot.dataset.alt || '');
        slot.appendChild(c);
        slot.classList.add('is-placeholder');
        paint(c, slot.dataset.art);
        resolve();
      };
      img.src = slot.dataset.src;
    });
  }

  function repaintAll() {
    document.querySelectorAll('.is-placeholder canvas').forEach((c) => {
      delete c.dataset.painted;
      paint(c, c.parentElement.dataset.art);
    });
  }

  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(repaintAll, 250); });

  return { mount, repaintAll };
})();
