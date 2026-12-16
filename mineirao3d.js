/* Mineirão em 3D, visto de cima.
   Modelo gerado no Tripo (assets/mineirao.glb), pintado aqui por partes:
   cobertura, pilares de concreto, arquibancada azul e o gramado no miolo. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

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
  /* ---------- Paleta (cores do projeto) ----------
     O modelo (gerado no Tripo) chega sem textura, dividido em 7 materiais
     pela posição de cada face; a cor de cada um é definida aqui. */
  const C = {
    esplanada: 0x1a2f60,
    grama: 0x225f37,
    arquibancada: 0x1f4fb8,
    cobertura: 0xf4f7fc,
    "cobertura-baixo": 0xa9b4c9,
    concreto: 0xd4dbe8,
    fachada: 0x46526e,
    grassA: "#2f7d47",
    grassB: "#2a7140",
  };

  const S = 320; // escala do modelo (1 unidade do GLB = 320 unidades da cena)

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

  // chão invisível que só recebe sombra: o fundo da seção aparece por trás
  const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 96), new THREE.ShadowMaterial({ opacity: 0.45 }));
  ground.rotation.x = -Math.PI / 2;
  ground.scale.y = 0.92;
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  stadium.add(ground);

  /* Arquibancada: faixas de degrau desenhadas no shader pela altura,
     para não depender de quantas faces o modelo tem */
  function withSteps(material) {
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vStepY;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvStepY = position.y;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vStepY;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float row = fract(vStepY * ${(1 / 0.0042).toFixed(3)});
          float edge = smoothstep(0.0, 0.08, row) * (1.0 - smoothstep(0.86, 1.0, row));
          diffuseColor.rgb *= mix(0.72, 1.0, edge);
          float ring = step(0.5, fract(vStepY * ${(1 / 0.03).toFixed(3)}));
          diffuseColor.rgb *= mix(1.0, 1.12, ring);`
        );
    };
    return material;
  }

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

  // campo em escala com o modelo (115 x 78 m), logo acima do piso do miolo
  const PITCH = 0.0029 * S; // metros -> unidades da cena
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(115 * PITCH, 78 * PITCH),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(-0.006 * S, 0.0102 * S, 0.007 * S);
  pitch.receiveShadow = true;

  /* ---------- Modelo do Mineirão ---------- */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    new URL("assets/mineirao.glb", document.baseURI).href,
    (gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(S);
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        const list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach((m) => {
          const cor = C[m.name];
          if (cor !== undefined) m.color.setHex(cor);
          m.roughness = m.name === "cobertura" ? 0.6 : 0.85;
          m.metalness = 0;
          m.side = THREE.DoubleSide;
          if (m.name === "arquibancada") withSteps(m);
        });
      });
      stadium.add(model, pitch);
      art.classList.add("has-3d");
      resize();
    },
    undefined,
    () => { /* sem o modelo, a ilustração em SVG continua no lugar */ }
  );

  /* ---------- Câmera e tamanho ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // aproxima ou afasta para o estádio caber na largura disponível
    const dist = (camera.aspect < 1 ? 730 : 580) * (w < 520 ? 1.12 : 1);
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
}
