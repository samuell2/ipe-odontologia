/* =========================================================
   Dente 3D (Three.js) guiado pela rolagem (ScrollTrigger).
   - Modelo: molar gerado em código (img/dente.glb; fontes/gera-dente-3d.py), com sombra dos sulcos
     e cor de esmalte/raiz já gravadas em cada vértice. Só é baixado quando a seção se aproxima.
   - A rolagem escolhe um ponto num caminho de 6 poses (frente, vista de cima, lado, raízes por baixo,
     três quartos e frente de novo). O dente persegue esse ponto com amortecimento e "flutua" de leve,
     por isso o movimento continua macio mesmo com a rolagem aos trancos.
   - Só desenha enquanto a seção está na tela. Sem WebGL ou com movimento reduzido: imagem fixa.
   ========================================================= */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const secao = document.querySelector(".dente3d");
const palco = secao?.querySelector(".dente3d__palco");
const canvas = secao?.querySelector(".dente3d__canvas");
const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Caminho de poses (giro, inclinação e rolamento em radianos; zoom; deslocamento x/y no palco)
const POSES = [
  { giro: -0.50, inclina: 0.20, rola: -0.08, zoom: 1.00, x: 0.00, y: 0.00 },  // de frente, levemente de cima
  { giro: 0.55, inclina: 1.12, rola: 0.10, zoom: 1.22, x: 0.05, y: -0.18 },   // vista de cima: cúspides e sulcos
  { giro: 1.75, inclina: 0.18, rola: 0.16, zoom: 1.04, x: -0.08, y: 0.02 },   // de lado
  { giro: 3.05, inclina: -0.62, rola: -0.10, zoom: 1.10, x: 0.00, y: 0.20 },  // por baixo: as raízes e a furca
  { giro: 4.35, inclina: 0.55, rola: -0.18, zoom: 1.06, x: 0.08, y: -0.05 },  // três quartos, por trás
  { giro: 5.78, inclina: 0.22, rola: -0.06, zoom: 1.02, x: 0.00, y: 0.00 },   // volta completa, de frente
];
const CHAVES = Object.keys(POSES[0]);

// Interpolação Catmull-Rom entre as poses: curva contínua, sem "quinas" na passagem de uma pose para outra
function poseEm(p) {
  const n = POSES.length - 1;
  const t = Math.min(Math.max(p, 0), 1) * n;
  const i = Math.min(Math.floor(t), n - 1);
  const u = t - i, u2 = u * u, u3 = u2 * u;
  const p0 = POSES[Math.max(i - 1, 0)], p1 = POSES[i], p2 = POSES[i + 1], p3 = POSES[Math.min(i + 2, n)];
  const saida = {};
  for (const k of CHAVES) {
    saida[k] = 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2
      + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);
  }
  return saida;
}

// Progresso da rolagem (0 a 1): escrito pela coreografia e lido pelo 3D
const estado = { p: 0 };
let acorda = () => {};   // vira "volte a desenhar" quando o 3D estiver pronto

function temWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

// Espera o main.js montar o GSAP, o ScrollTrigger e o Lenis (ele roda no DOMContentLoaded)
const domPronto = new Promise((ok) => {
  if (document.readyState === "complete") ok();
  else window.addEventListener("DOMContentLoaded", () => setTimeout(ok, 0), { once: true });
});

if (secao && !reduz) {
  domPronto.then(() => {
    if (!window.gsap || !window.ScrollTrigger) return;
    coreografia();
    if (canvas && temWebGL()) {
      // O modelo só é baixado quando a seção estiver a uma tela de distância
      ScrollTrigger.create({
        trigger: secao, start: "top bottom+=100%", once: true,
        onEnter: () => inicia().catch((e) => console.warn("Dente 3D: usando a imagem fixa.", e)),
      });
    }
  });
}

async function inicia() {
  // ---- Cena ----
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.8;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 5.6);

  // Luz quente principal (tom da madeira), contraluz verde-clara no contorno e preenchimento suave por baixo
  const principal = new THREE.DirectionalLight(0xffe6cf, 2.6);
  principal.position.set(3, 4, 4);
  const contraluz = new THREE.DirectionalLight(0xbfe3d4, 2.2);
  contraluz.position.set(-4, 2, -3);
  const baixo = new THREE.DirectionalLight(0xffffff, 0.5);
  baixo.position.set(-2, -3, 3);
  cena.add(principal, contraluz, baixo);

  // ---- Dente ----
  const gltf = await new GLTFLoader().loadAsync(new URL("../img/dente.glb", import.meta.url).href);
  const esmalte = new THREE.MeshPhysicalMaterial({
    vertexColors: true, color: 0xffffff, roughness: 0.32, metalness: 0, ior: 1.6, specularIntensity: 0.7,
    clearcoat: 0.6, clearcoatRoughness: 0.2,
    sheen: 0.5, sheenColor: new THREE.Color(0xf6e7cf), sheenRoughness: 0.45,
  });
  const dente = gltf.scene;
  dente.traverse((o) => { if (o.isMesh) o.material = esmalte; });

  // ---- Anéis champanhe (o dourado da logo) orbitando o dente ----
  const ouro = new THREE.MeshPhysicalMaterial({ color: 0xdcc39f, metalness: 1, roughness: 0.28, clearcoat: 0.4 });
  const aneis = new THREE.Group();
  const anel1 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.009, 12, 220), ouro);
  const anel2 = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.005, 10, 220), ouro);
  anel1.rotation.set(1.25, 0.15, 0);
  anel2.rotation.set(1.05, -0.35, 0.4);
  aneis.add(anel1, anel2);

  // Pivôs: inclinação e rolamento por fora; giro em torno do eixo do próprio dente por dentro
  const inclina = new THREE.Group();
  const gira = new THREE.Group();
  gira.add(dente);
  inclina.add(gira);
  cena.add(inclina, aneis);

  // ---- Movimento: persegue a pose da rolagem com amortecimento + flutuação ----
  const atual = poseEm(estado.p);
  let tempo = 0;
  function aplica(dt) {
    const alvo = poseEm(estado.p);
    const k = 1 - Math.exp(-dt * 4.5);   // fração do caminho por quadro (independe da taxa de quadros)
    for (const c of CHAVES) atual[c] += (alvo[c] - atual[c]) * k;
    tempo += dt;
    const flutua = Math.sin(tempo * 1.1) * 0.045;
    gira.rotation.y = atual.giro + Math.sin(tempo * 0.6) * 0.06;
    inclina.rotation.set(atual.inclina + Math.sin(tempo * 0.8) * 0.03, 0, atual.rola);
    inclina.scale.setScalar(atual.zoom);
    inclina.position.set(atual.x, atual.y + flutua, 0);
    aneis.rotation.set(Math.sin(tempo * 0.35) * 0.12, tempo * 0.18 + atual.giro * 0.35, 0);
    aneis.position.y = flutua * 0.6;
    aneis.scale.setScalar(0.94 + atual.zoom * 0.06);
  }

  // ---- Laço de desenho: só roda com a seção visível ----
  let ativo = false, ultimo = 0, quadro = 0;
  function loop(agora) {
    const dt = Math.min((agora - ultimo) / 1000 || 0.016, 0.05);
    ultimo = agora;
    aplica(dt);
    renderer.render(cena, camera);
    quadro = ativo ? requestAnimationFrame(loop) : 0;
  }
  acorda = () => {
    if (!ativo || quadro) return;
    ultimo = performance.now();
    quadro = requestAnimationFrame(loop);
  };
  // Observa a visibilidade real (enquanto presa, a seção continua na tela; um gatilho de rolagem não percebe isso)
  new IntersectionObserver(([e]) => { ativo = e.isIntersecting; if (ativo) acorda(); }).observe(palco);
  ativo = ScrollTrigger.isInViewport(palco);

  // ---- Tamanho ----
  function ajusta() {
    const w = palco.clientWidth, h = palco.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(cena, camera);
  }
  new ResizeObserver(ajusta).observe(palco);
  ajusta();

  // Primeiro quadro já na pose certa; só então troca a imagem fixa pelo canvas
  aplica(10);
  renderer.render(cena, camera);
  secao.classList.add("dente3d--3d");
  acorda();
}

// ---- Coreografia da rolagem (funciona com o 3D ou com a imagem fixa) ----
function coreografia() {
  const etapas = gsap.utils.toArray(".dente3d__etapas li");
  const barras = gsap.utils.toArray(".dente3d__progresso b");
  const mm = gsap.matchMedia();

  // Computador: a seção fica parada; o dente percorre as poses e as três etapas se revezam
  mm.add("(min-width: 961px)", () => {
    secao.classList.add("dente3d--fixo");
    gsap.set(etapas.slice(1), { autoAlpha: 0, y: 24 });
    gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: () => acorda(),
      scrollTrigger: {
        trigger: secao, start: "top top", end: () => "+=" + Math.round(window.innerHeight * 2.4),
        pin: true, scrub: 0.6, invalidateOnRefresh: true,
      },
    })
      .to(estado, { p: 1, duration: 3 }, 0)
      .to(barras[0], { scaleX: 1, duration: 1 }, 0)
      .to(etapas[0], { autoAlpha: 0, y: -24, duration: 0.25 }, 0.9)
      .to(etapas[1], { autoAlpha: 1, y: 0, duration: 0.25 }, 1.05)
      .to(barras[1], { scaleX: 1, duration: 1 }, 1)
      .to(etapas[1], { autoAlpha: 0, y: -24, duration: 0.25 }, 1.9)
      .to(etapas[2], { autoAlpha: 1, y: 0, duration: 0.25 }, 2.05)
      .to(barras[2], { scaleX: 1, duration: 1 }, 2);
    return () => { secao.classList.remove("dente3d--fixo"); };
  });

  // Celular e tablet: sem prender a tela; o dente percorre as poses enquanto a seção passa e as etapas aparecem em lista
  mm.add("(max-width: 960px)", () => {
    gsap.to(estado, {
      p: 1, ease: "none", onUpdate: () => acorda(),
      scrollTrigger: { trigger: secao, start: "top bottom", end: "bottom top", scrub: 0.6 },
    });
    gsap.set(etapas, { autoAlpha: 0, y: 24 });
    ScrollTrigger.batch(etapas, {
      start: "top 90%", once: true,
      onEnter: (lote) => {
        const ate = { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.12, ease: "power3.out", overwrite: true };
        const passou = lote.filter((el) => el.getBoundingClientRect().bottom < 0);
        if (passou.length) gsap.set(passou, { ...ate, duration: 0, stagger: 0 });
        const naTela = lote.filter((el) => !passou.includes(el));
        if (naTela.length) gsap.to(naTela, ate);
      },
    });
  });

  // A seção presa muda a altura da página: reordena e recalcula todos os gatilhos
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}
