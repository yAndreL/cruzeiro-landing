/* Mineirão em 3D, visto de cima.
   Modelo procedural ilustrativo: gramado, dois anéis de arquibancada,
   fachada com pilares de concreto e anel de cobertura. */
import * as THREE from "three";

const host = document.querySelector(".stadium__3d");
const art = document.querySelector(".stadium__art");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

if (host && webglOk()) build();

function build() {
  /* ---------- Paleta (cores do projeto) ---------- */
  const C = {
    ground: 0x0c2452,
    plaza: 0x0e2350,
    concrete: 0xd4dbe8,
    concreteDark: 0xa9b4c9,
    seatLow: 0x1f4fb8,
    seatHigh: 0x2d63d6,
    roof: 0xf4f7fc,
    grassA: "#2f7d47",
    grassB: "#2a7140",
    track: 0x1d5a35,
  };

  const K = 0.78; // achatamento da elipse (o Mineirão é oval)

  /* ---------- Cena ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 4 / 3, 10, 2000);

  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0b1a3d, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(160, 280, 110);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 50, far: 700 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  scene.add(sun);

  const stadium = new THREE.Group();
  scene.add(stadium);

  const mat = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });

  /* Grupo achatado: tudo que é "de revolução" vira elipse aqui */
  const oval = new THREE.Group();
  oval.scale.z = K;
  stadium.add(oval);

  function lathe(points, material, segments = 160) {
    const geo = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    material.side = THREE.DoubleSide;
    oval.add(mesh);
    return mesh;
  }

  /* Degraus de arquibancada: perfil em escada */
  function steps(r0, y0, r1, y1, n) {
    const pts = [];
    const dr = (r1 - r0) / n, dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const r = r0 + dr * i, y = y0 + dy * i;
      pts.push([r, y], [r, y + dy]);
    }
    pts.push([r1, y1]);
    return pts;
  }

  /* ---------- Chão e esplanada ---------- */
  // chão invisível que só recebe sombra: o fundo da seção aparece por trás
  const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 96), new THREE.ShadowMaterial({ opacity: 0.45 }));
  ground.rotation.x = -Math.PI / 2;
  ground.scale.y = K;
  ground.receiveShadow = true;
  stadium.add(ground);

  const plaza = new THREE.Mesh(new THREE.RingGeometry(130, 168, 128), mat(C.plaza, { transparent: true, opacity: 0.55 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.scale.y = K;
  plaza.position.y = 0.2;
  plaza.receiveShadow = true;
  stadium.add(plaza);

  /* Faixa entre o gramado e a arquibancada */
  const apron = new THREE.Mesh(new THREE.CircleGeometry(80, 96), mat(C.track));
  apron.rotation.x = -Math.PI / 2;
  apron.scale.y = K;
  apron.position.y = 0.3;
  apron.receiveShadow = true;
  stadium.add(apron);

  /* ---------- Gramado (textura desenhada em canvas) ---------- */
  const tex = (() => {
    const W = 1150, H = 780, s = 10; // 115m x 78m, 10px por metro
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const bands = 14;
    for (let i = 0; i < bands; i++) {
      g.fillStyle = i % 2 ? C.grassA : C.grassB;
      g.fillRect((W / bands) * i, 0, W / bands + 1, H);
    }
    g.strokeStyle = "rgba(255,255,255,.92)";
    g.lineWidth = 3;
    const x0 = 5 * s, y0 = 5 * s, L = 105 * s, Wd = 68 * s;
    g.strokeRect(x0, y0, L, Wd);
    g.beginPath(); g.moveTo(W / 2, y0); g.lineTo(W / 2, y0 + Wd); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, 9.15 * s, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(W / 2, H / 2, 4, 0, Math.PI * 2); g.fill();
    for (const side of [0, 1]) {
      const dir = side ? -1 : 1;
      const gx = side ? x0 + L : x0;
      g.strokeRect(side ? gx - 16.5 * s : gx, H / 2 - 20.16 * s, 16.5 * s, 40.32 * s);
      g.strokeRect(side ? gx - 5.5 * s : gx, H / 2 - 9.16 * s, 5.5 * s, 18.32 * s);
      g.beginPath(); g.arc(gx + dir * 11 * s, H / 2, 4, 0, Math.PI * 2); g.fill();
      g.beginPath();
      g.arc(gx + dir * 11 * s, H / 2, 9.15 * s, side ? Math.PI - 0.93 : -0.93, side ? Math.PI + 0.93 : 0.93);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  })();

  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(115, 78), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.5;
  pitch.receiveShadow = true;
  stadium.add(pitch);

  /* ---------- Arquibancadas ---------- */
  // muro baixo em volta do campo
  lathe([[80, 0], [80, 2.2], [81, 2.2]], mat(C.concrete));
  // anel inferior
  lathe(steps(81, 2.2, 104, 15, 14), mat(C.seatLow));
  // circulação entre os anéis
  lathe([[104, 15], [108, 15], [108, 19]], mat(C.concreteDark));
  // anel superior
  lathe(steps(108, 19, 134, 40, 16), mat(C.seatHigh));
  // borda e fachada
  lathe([[134, 40], [137, 40], [137, 0]], mat(C.concrete));

  /* ---------- Cobertura (anel branco) ---------- */
  lathe(
    [[118, 47.5], [141, 49], [141, 50.2], [118, 48.4], [118, 47.5]],
    mat(C.roof, { roughness: 0.55, transparent: true, opacity: 0.93 })
  );

  /* ---------- Pilares de concreto da fachada ---------- */
  const N = 88;
  const pillarGeo = new THREE.BoxGeometry(2.4, 52, 6);
  pillarGeo.translate(0, 26, 0);
  const pillarMat = mat(C.concrete);
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, N);
  pillars.castShadow = true;
  pillars.receiveShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const R = 141;
    pos.set(Math.cos(a) * R, 0, Math.sin(a) * R * K);
    // normal da elipse para virar o pilar para fora
    const nx = Math.cos(a) / R, nz = Math.sin(a) / (R * K * K);
    const ang = Math.atan2(nz, nx);
    e.set(0, -ang, 0.12); // leve inclinação para fora, como os pórticos do estádio
    q.setFromEuler(e);
    m.compose(pos, q, scl);
    pillars.setMatrixAt(i, m);
  }
  stadium.add(pillars);

  /* ---------- Câmera e tamanho ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // aproxima ou afasta para o estádio caber na largura disponível
    const dist = (camera.aspect < 1 ? 560 : 445) * (w < 520 ? 1.18 : 1);
    camera.position.set(0, dist * 0.93, dist * 0.37);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    render();
  }

  /* ---------- Interação: arrastar para girar ---------- */
  let angle = -0.35, velocity = 0, dragging = false, lastX = 0;
  const el = renderer.domElement;
  el.style.touchAction = "pan-y";
  el.addEventListener("pointerdown", (ev) => {
    dragging = true; lastX = ev.clientX; el.setPointerCapture(ev.pointerId);
    host.classList.add("is-dragging");
  });
  el.addEventListener("pointermove", (ev) => {
    if (!dragging) return;
    const dx = ev.clientX - lastX; lastX = ev.clientX;
    velocity = dx * 0.006;
    angle += velocity;
    render();
  });
  const stop = () => { dragging = false; host.classList.remove("is-dragging"); };
  el.addEventListener("pointerup", stop);
  el.addEventListener("pointercancel", stop);

  /* ---------- Loop (só roda quando visível) ---------- */
  let visible = false, raf = 0, last = performance.now();
  function render() {
    stadium.rotation.y = angle;
    renderer.render(scene, camera);
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!dragging) {
      velocity *= 0.94;
      angle += velocity + (reduceMotion ? 0 : dt * 0.07);
    }
    render();
    if (visible) raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }).observe(host);

  new ResizeObserver(resize).observe(host);
  resize();
  art.classList.add("has-3d");
}
