/* =========================================================
   Dente 3D (Three.js) que gira conforme a rolagem (ScrollTrigger).
   - O modelo é um molar gerado em código (img/dente.glb, ~330 KB) e só é baixado quando a seção se aproxima.
   - Sem WebGL, com movimento reduzido ou se algo falhar, fica a imagem fixa (img/dente-3d.webp).
   - Só desenha quando algo muda (rolagem ou tamanho): nada roda em segundo plano.
   ========================================================= */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const secao = document.querySelector(".dente3d");
const palco = secao?.querySelector(".dente3d__palco");
const canvas = secao?.querySelector(".dente3d__canvas");
const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

// Estado animado pela rolagem (o 3D lê daqui quando estiver pronto)
const estado = { giro: -0.55, inclina: 0.22, zoom: 1, sobe: 0 };
let desenha = () => {};   // vira o desenho do Three.js quando o modelo carregar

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
  renderer.toneMappingExposure = 0.98;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 4.7);

  // Luz quente principal (tom da madeira) e contraluz fria para destacar o contorno
  const principal = new THREE.DirectionalLight(0xffe3c8, 2.2);
  principal.position.set(3, 4, 4);
  const contraluz = new THREE.DirectionalLight(0xcfe6dc, 1.6);
  contraluz.position.set(-4, 1.5, -3);
  cena.add(principal, contraluz, new THREE.AmbientLight(0xffffff, 0.25));

  // ---- Modelo ----
  const gltf = await new GLTFLoader().loadAsync(new URL("../img/dente.glb", import.meta.url).href);
  const esmalte = new THREE.MeshPhysicalMaterial({
    color: 0xf1e9dc, roughness: 0.3, metalness: 0,
    clearcoat: 0.7, clearcoatRoughness: 0.22,
    sheen: 0.4, sheenColor: new THREE.Color(0xf1e2c9), sheenRoughness: 0.5,
  });
  const dente = gltf.scene;
  dente.traverse((o) => { if (o.isMesh) o.material = esmalte; });

  // Pivô: inclinação (x) separada do giro (y), para o giro ser sempre em torno do eixo do dente
  const inclina = new THREE.Group();
  const gira = new THREE.Group();
  gira.add(dente);
  inclina.add(gira);
  cena.add(inclina);

  function aplica() {
    gira.rotation.y = estado.giro;
    inclina.rotation.x = estado.inclina;
    inclina.rotation.z = -0.08;
    inclina.scale.setScalar(estado.zoom);
    inclina.position.y = estado.sobe;
  }

  // ---- Tamanho e desenho sob demanda ----
  let pedido = 0;
  desenha = () => {
    if (pedido) return;
    pedido = requestAnimationFrame(() => { pedido = 0; aplica(); renderer.render(cena, camera); });
  };
  function ajusta() {
    const w = palco.clientWidth, h = palco.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    desenha();
  }
  new ResizeObserver(ajusta).observe(palco);
  ajusta();

  // Mostra o canvas só depois do primeiro desenho (a imagem fixa fica até lá)
  aplica();
  renderer.render(cena, camera);
  secao.classList.add("dente3d--3d");

  window.addEventListener("resize", () => desenha(), { passive: true });
  desenha();
}

// ---- Coreografia da rolagem (funciona com o 3D ou com a imagem fixa) ----
function coreografia() {
  const etapas = gsap.utils.toArray(".dente3d__etapas li");
  const barras = gsap.utils.toArray(".dente3d__progresso b");
  const mm = gsap.matchMedia();

  // Computador: a seção fica parada; o dente dá uma volta e as três etapas se revezam
  mm.add("(min-width: 961px)", () => {
    secao.classList.add("dente3d--fixo");
    gsap.set(etapas.slice(1), { autoAlpha: 0, y: 24 });
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: () => desenha(),
      scrollTrigger: { trigger: secao, start: "top top", end: () => "+=" + Math.round(window.innerHeight * 2.2), pin: true, scrub: 0.8, invalidateOnRefresh: true },
    });
    // 1) "Olhar de perto": inclina para mostrar as cúspides e aproxima
    tl.to(estado, { giro: 1.0, inclina: 0.62, zoom: 1.12, sobe: -0.12, duration: 1, ease: "sine.inOut" }, 0)
      .to(barras[0], { scaleX: 1, duration: 1 }, 0)
    // 2) "Planejar antes de tratar": volta de lado, mostrando as raízes
      .to(etapas[0], { autoAlpha: 0, y: -24, duration: 0.25 }, 0.9)
      .to(etapas[1], { autoAlpha: 1, y: 0, duration: 0.25 }, 1.05)
      .to(estado, { giro: 3.1, inclina: -0.05, zoom: 1, sobe: 0, duration: 1, ease: "sine.inOut" }, 1)
      .to(barras[1], { scaleX: 1, duration: 1 }, 1)
    // 3) "Preservar o que é seu": completa a volta e para de frente
      .to(etapas[1], { autoAlpha: 0, y: -24, duration: 0.25 }, 1.9)
      .to(etapas[2], { autoAlpha: 1, y: 0, duration: 0.25 }, 2.05)
      .to(estado, { giro: 5.73, inclina: 0.18, zoom: 1.04, duration: 1, ease: "sine.inOut" }, 2)
      .to(barras[2], { scaleX: 1, duration: 1 }, 2);
    return () => { secao.classList.remove("dente3d--fixo"); };
  });

  // Celular e tablet: sem prender a tela; o dente gira enquanto a seção passa e as etapas aparecem em lista
  mm.add("(max-width: 960px)", () => {
    gsap.to(estado, {
      giro: 3.6, inclina: 0.45, ease: "none", onUpdate: () => desenha(),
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
