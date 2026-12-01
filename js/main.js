/* =========================================================
   Ipê Odontologia — interações
   ========================================================= */

// ---- CONFIGURAÇÃO DO CLIENTE (troque aqui) ----
const CONFIG = {
  // Número com DDI + DDD, só dígitos
  whatsapp: "5534900000000",
  mensagemPadrao: "Olá! Vim pelo site e gostaria de agendar uma avaliação.",
  // Chave gratuita do Web3Forms (https://web3forms.com) para receber o formulário por e-mail.
  // Deixe vazio para o formulário abrir o WhatsApp com os dados preenchidos.
  web3formsKey: "",
};

const reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- Links de WhatsApp ----
function linkWhatsApp(msg) {
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg || CONFIG.mensagemPadrao)}`;
}
document.querySelectorAll("[data-whatsapp]").forEach((a) => {
  a.href = linkWhatsApp(a.dataset.msg);
  a.target = "_blank";
  a.rel = "noopener";
});

// ---- Topo: sombra ao rolar + menu mobile ----
const topo = document.getElementById("topo");
const menu = document.getElementById("menu");
const toggle = document.querySelector(".menu-toggle");

window.addEventListener("scroll", () => {
  topo.classList.toggle("rolou", window.scrollY > 10);
}, { passive: true });

toggle.addEventListener("click", () => {
  const aberto = toggle.getAttribute("aria-expanded") === "true";
  toggle.setAttribute("aria-expanded", String(!aberto));
  toggle.setAttribute("aria-label", aberto ? "Abrir menu" : "Fechar menu");
  menu.classList.toggle("aberto", !aberto);
});
menu.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", "false");
    menu.classList.remove("aberto");
  })
);

// ---- Antes e depois ----
const quadro = document.getElementById("comparar");
const range = document.getElementById("comparar-range");
function atualizaComparacao(v) {
  quadro.style.setProperty("--pos", `${v}%`);
}
range.addEventListener("input", (e) => atualizaComparacao(e.target.value));
atualizaComparacao(range.value);

// ---- Formulário ----
const form = document.getElementById("form-contato");
const status = document.getElementById("form-status");

function marcaErro(input, texto) {
  const campo = input.closest(".campo");
  const alvo = campo ? campo.querySelector(".campo__erro") : form.querySelector(".campo__erro--aceite");
  if (campo) campo.classList.toggle("erro", !!texto);
  if (alvo) alvo.textContent = texto || "";
}

function valida() {
  let ok = true;
  const nome = form.nome;
  const tel = form.telefone;
  const aceite = form.aceite;

  if (nome.value.trim().length < 2) { marcaErro(nome, "Informe seu nome."); ok = false; }
  else marcaErro(nome, "");

  const digitos = tel.value.replace(/\D/g, "");
  if (digitos.length < 10 || digitos.length > 11) { marcaErro(tel, "Informe o WhatsApp com DDD, ex.: (34) 90000-0000."); ok = false; }
  else marcaErro(tel, "");

  if (!aceite.checked) { marcaErro(aceite, "Marque a concordância para enviar."); ok = false; }
  else marcaErro(aceite, "");

  return ok;
}

// Máscara simples de telefone
form.telefone.addEventListener("input", (e) => {
  const d = e.target.value.replace(/\D/g, "").slice(0, 11);
  let f = d;
  if (d.length > 2) f = `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length > 7) f = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  e.target.value = f;
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  status.className = "form__status";
  status.textContent = "";
  if (!valida()) {
    form.querySelector(".erro input, .aceite input:not(:checked)")?.focus();
    return;
  }
  if (form.botcheck.checked) return; // robô

  const dados = {
    nome: form.nome.value.trim(),
    telefone: form.telefone.value,
    interesse: form.interesse.value,
    periodo: form.periodo.value,
    mensagem: form.mensagem.value.trim(),
  };

  // Sem chave de e-mail configurada: envia pelo WhatsApp
  if (!CONFIG.web3formsKey) {
    const texto =
      `Olá! Meu nome é ${dados.nome}.\n` +
      `Tenho interesse em: ${dados.interesse}.\n` +
      `Melhor período: ${dados.periodo}.\n` +
      `Meu WhatsApp: ${dados.telefone}` +
      (dados.mensagem ? `\n\n${dados.mensagem}` : "");
    window.open(linkWhatsApp(texto), "_blank", "noopener");
    status.classList.add("ok");
    status.textContent = "Abrimos o WhatsApp com sua mensagem pronta. É só tocar em enviar.";
    return;
  }

  const botao = form.querySelector("button[type=submit]");
  botao.disabled = true;
  botao.textContent = "Enviando…";
  try {
    const resp = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: CONFIG.web3formsKey,
        subject: `Novo pedido de horário: ${dados.nome}`,
        from_name: "Site Ipê Odontologia",
        ...dados,
      }),
    });
    const json = await resp.json();
    if (!json.success) throw new Error(json.message);
    form.reset();
    status.classList.add("ok");
    status.textContent = "Pedido enviado. Vamos responder pelo WhatsApp em até 1 hora no horário comercial.";
  } catch (err) {
    status.classList.add("falha");
    status.textContent = "Não foi possível enviar agora. Tente de novo ou chame no WhatsApp: (34) 90000-0000.";
  } finally {
    botao.disabled = false;
    botao.textContent = "Pedir horário";
  }
});

// ---- Bibliotecas externas (carregadas com defer) ----
window.addEventListener("DOMContentLoaded", () => {
  // Carrossel de tratamentos
  if (window.Swiper) {
    new Swiper(".tratamentos__swiper", {
      slidesPerView: 1.12,
      spaceBetween: 16,
      grabCursor: true,
      keyboard: { enabled: true, onlyInViewport: true },
      a11y: { prevSlideMessage: "Tratamento anterior", nextSlideMessage: "Próximo tratamento" },
      navigation: { prevEl: "#trat-prev", nextEl: "#trat-next" },
      pagination: { el: ".swiper-pagination", clickable: true },
      speed: reduzMovimento ? 0 : 600,
      breakpoints: {
        600: { slidesPerView: 2.1, spaceBetween: 20 },
        960: { slidesPerView: 3.15, spaceBetween: 24 },
      },
    });
  }

  if (!window.gsap || reduzMovimento) return;
  gsap.registerPlugin(ScrollTrigger);

  // ---- Cena de abertura: a escova limpa os dentes conforme a página rola ----
  const cena = document.getElementById("cena");
  if (cena) {
    cena.classList.add("cena--animada");
    const q = (s) => cena.querySelectorAll(s);
    // No celular, aproxima o enquadramento para os dentes ficarem maiores
    const svgCena = cena.querySelector(".cena__svg");
    const ajustaEnquadramento = () =>
      svgCena.setAttribute("viewBox", window.matchMedia("(max-width: 600px)").matches ? "130 70 740 380" : "0 0 1000 500");
    ajustaEnquadramento();
    window.addEventListener("resize", ajustaEnquadramento, { passive: true });
    const escova = document.getElementById("escova");
    const dentes = [...q(".dente")];
    const centros = [230, 410, 590, 770];     // posição x de cada dente no desenho
    const contato = 85;                        // meio das cerdas, a partir da ponta da escova
    const xInicio = 50, xFim = 900, tIni = 1, tFim = 7;
    const passa = (cx) => tIni + ((cx - contato - xInicio) / (xFim - xInicio)) * (tFim - tIni);

    // Estado inicial: dentes sujos e tristes, escova fora da tela
    gsap.set(q(".dente__amarelado"), { opacity: 0.75 });
    gsap.set(q(".dente__manchas, .dente__sobrancelha"), { opacity: 1 });
    gsap.set(q(".dente__boca--triste"), { opacity: 1 });
    gsap.set(q(".dente__boca--feliz"), { scale: 0, transformOrigin: "50% 0%" });
    gsap.set(q(".dente__bochecha"), { opacity: 0 });
    gsap.set(q(".dente__espuma"), { opacity: 1 });
    gsap.set(q(".dente__espuma circle"), { scale: 0, opacity: 0, transformOrigin: "50% 50%" });
    gsap.set(q(".cena__brilho"), { scale: 0, rotation: -90, transformOrigin: "50% 50%" });
    gsap.set(escova, { x: -650, y: 160, rotation: -8, transformOrigin: "85px 0px" });

    const tl = gsap.timeline({
      defaults: { ease: "power1.inOut" },
      scrollTrigger: {
        trigger: cena,
        start: () => `top ${topo.offsetHeight}px`,
        end: "+=200%",
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
      },
    });

    // Escova entra, atravessa os dentes esfregando e sai pela direita
    tl.to(escova, { x: xInicio, y: 120, rotation: 0, duration: tIni, ease: "power2.out" }, 0)
      .to(escova, { x: xFim, duration: tFim - tIni, ease: "none" }, tIni)
      .to(escova, { y: 225, duration: 0.25, repeat: 23, yoyo: true, ease: "sine.inOut" }, tIni)
      .to(escova, { rotation: 4, duration: 0.5, repeat: 11, yoyo: true, ease: "sine.inOut" }, tIni);

    // Cada dente fica limpo quando a escova passa por ele
    dentes.forEach((d, i) => {
      const t = passa(centros[i]);
      const s = (sel) => d.querySelectorAll(sel);
      tl.to(s(".dente__espuma circle"), { scale: 1, opacity: 1, duration: 0.35, stagger: 0.03, ease: "back.out(2)" }, t - 0.3)
        .to(s(".dente__manchas, .dente__amarelado, .dente__sobrancelha"), { opacity: 0, duration: 0.5 }, t - 0.2)
        .to(s(".dente__boca--triste"), { opacity: 0, duration: 0.2 }, t + 0.25)
        .to(s(".dente__boca--feliz"), { scale: 1, duration: 0.35, ease: "back.out(2.5)" }, t + 0.3)
        .to(s(".dente__bochecha"), { opacity: 0.7, duration: 0.3 }, t + 0.35)
        .to(d, { y: -14, duration: 0.18, repeat: 1, yoyo: true, ease: "power2.out" }, t + 0.3);
    });

    // Final: espuma some, brilhos aparecem e os dentes comemoram
    tl.to(escova, { x: 1750, y: 40, rotation: -12, duration: 0.9, ease: "power2.in" }, tFim)
      .to(q(".dente__espuma circle"), { scale: 1.4, opacity: 0, duration: 0.5, stagger: 0.01 }, tFim)
      .to(q(".cena__brilho"), { scale: 1, rotation: 0, duration: 0.6, stagger: 0.07, ease: "back.out(3)" }, tFim + 0.2)
      .to(dentes, { y: -22, duration: 0.25, stagger: 0.08, repeat: 1, yoyo: true, ease: "power2.out" }, tFim + 0.4)
      .to({}, { duration: 0.8 }); // pausa curta antes de soltar a página

    // Legendas que trocam conforme a escova avança (uma frase por vez)
    const legendas = [...q(".cena__legenda")];
    const tp = centros.map(passa);             // momento em que a escova passa em cada dente
    const janelas = [                          // [entra, sai] de cada legenda
      [0, 0.6],
      [tp[0] - 0.6, tp[1] + 0.4],
      [tp[1] + 0.6, tp[2] + 0.5],
      [tp[2] + 0.7, tFim - 0.3],
      [tFim + 0.5, null],
    ];
    gsap.set(legendas[0], { autoAlpha: 1 });
    janelas.forEach(([entra, sai], i) => {
      const el = legendas[i];
      if (i > 0) tl.fromTo(el, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, entra);
      if (sai !== null) tl.to(el, { autoAlpha: 0, y: -14, duration: 0.3, ease: "power2.in" }, sai);
    });

    // Barra de progresso acompanha a cena inteira
    tl.fromTo(cena.querySelector(".cena__progresso span"), { scaleX: 0 }, { scaleX: 1, ease: "none", duration: tl.duration() }, 0);
  }

  // Entrada do hero com o "sorriso" se desenhando (agora dispara quando o hero aparece)
  const arco = document.querySelector(".sorriso path");
  const comprimento = arco.getTotalLength();
  gsap.set(arco, { strokeDasharray: comprimento, strokeDashoffset: comprimento });

  gsap.timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger: ".hero", start: "top 75%" } })
    .from(".hero__titulo .linha > span", { yPercent: 110, duration: 1, stagger: 0.12 })
    .to(arco, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, "-=0.45")
    .from(".hero__lead, .hero__acoes", { opacity: 0, y: 16, duration: 0.7, stagger: 0.1 }, "-=0.7")
    .from(".agenda", { opacity: 0, y: 30, duration: 0.8 }, "-=0.6")
    .from(".agenda__lista li", { opacity: 0, x: -12, duration: 0.4, stagger: 0.08 }, "-=0.4");

  // Recalcula posições depois que as fontes carregam (o título muda de altura)
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  // Passos da primeira consulta aparecem em sequência
  gsap.from(".passos__lista li", {
    scrollTrigger: { trigger: ".passos__lista", start: "top 80%" },
    opacity: 0, y: 24, duration: 0.6, stagger: 0.15, ease: "power2.out",
  });

  // A barra do antes/depois faz uma "demonstração" quando aparece
  ScrollTrigger.create({
    trigger: "#comparar",
    start: "top 70%",
    once: true,
    onEnter: () => {
      const estado = { v: 50 };
      gsap.timeline()
        .to(estado, { v: 22, duration: 0.7, ease: "power2.inOut", onUpdate: () => atualizaComparacao(estado.v) })
        .to(estado, { v: 78, duration: 1, ease: "power2.inOut", onUpdate: () => atualizaComparacao(estado.v) })
        .to(estado, { v: 50, duration: 0.7, ease: "power2.inOut", onUpdate: () => { atualizaComparacao(estado.v); range.value = estado.v; } });
    },
  });
});
