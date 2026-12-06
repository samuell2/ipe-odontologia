/* =========================================================
   Dr. Flavio Schvartz Meireles — interações
   ========================================================= */

// ---- CONFIGURAÇÃO DO CONSULTÓRIO (troque aqui) ----
const CONFIG = {
  // Número com DDI + DDD, só dígitos
  whatsapp: "5534988598223",
  mensagemPadrao: "Olá, Dr. Flavio! Vim pelo site e gostaria de agendar uma consulta.",

  // Horários oferecidos no agendamento, por dia da semana (0 = domingo ... 6 = sábado).
  // Dia sem lista = consultório fechado.
  horarios: {
    1: ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
    2: ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
    3: ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
    4: ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
    5: ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
    6: ["08:00", "09:00", "10:00", "11:00", "12:00"],
  },
  diasAFrente: 21,          // quantos dias aparecem para escolher
  antecedenciaHoras: 2,     // horários de hoje só aparecem com essa folga
  // Feriados e dias sem atendimento (AAAA-MM-DD)
  datasFechadas: ["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"],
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

// ---- Agendamento: serviço, dia e horário viram uma mensagem de WhatsApp ----
const agendaForm = document.getElementById("agenda-form");
const diasEl = document.getElementById("dias");
const horariosEl = document.getElementById("horarios");
const agendaStatus = document.getElementById("agenda-status");
const notaPadrao = agendaStatus.textContent;

const fmtDiaSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
const fmtDiaLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
const fmtDiaCurto = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const deIso = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };

function horariosDoDia(data) {
  const lista = CONFIG.horarios[data.getDay()] || [];
  if (CONFIG.datasFechadas.includes(iso(data))) return [];
  const agora = new Date();
  if (iso(data) !== iso(agora)) return lista;
  const limite = agora.getTime() + CONFIG.antecedenciaHoras * 3600e3;
  return lista.filter((h) => {
    const [hh, mm] = h.split(":").map(Number);
    return new Date(data.getFullYear(), data.getMonth(), data.getDate(), hh, mm).getTime() >= limite;
  });
}

function montaDias() {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  let html = "";
  for (let i = 0; i < CONFIG.diasAFrente; i++) {
    const d = new Date(hoje);
    d.setDate(hoje.getDate() + i);
    if (!CONFIG.horarios[d.getDay()]) continue;          // dia sem atendimento nem aparece
    const livre = horariosDoDia(d).length > 0;
    const rotulo = i === 0 ? "hoje" : i === 1 ? "amanhã" : fmtDiaSemana.format(d).replace(".", "");
    html += `<label class="dia"><input type="radio" name="dia" value="${iso(d)}"${livre ? "" : " disabled"}>` +
      `<span><small>${rotulo}</small><b>${String(d.getDate()).padStart(2, "0")}</b><small>${d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</small></span></label>`;
  }
  diasEl.innerHTML = html;
}

function montaHorarios(dataIso) {
  const lista = horariosDoDia(deIso(dataIso));
  if (!lista.length) {
    horariosEl.innerHTML = '<p class="horarios__vazio">Sem horários neste dia. Escolha outro.</p>';
    return;
  }
  const grupos = { Manhã: [], Tarde: [], Noite: [] };
  lista.forEach((h) => {
    const hh = Number(h.slice(0, 2));
    (hh < 12 ? grupos.Manhã : hh < 18 ? grupos.Tarde : grupos.Noite).push(h);
  });
  horariosEl.innerHTML = Object.entries(grupos)
    .filter(([, hs]) => hs.length)
    .map(([nome, hs]) => `<p class="horarios__grupo">${nome}</p>` +
      hs.map((h) => `<label class="hora"><input type="radio" name="horario" value="${h}"><span>${h.replace(":", "h")}</span></label>`).join(""))
    .join("");
}

const marcado = (nome) => agendaForm.querySelector(`input[name="${nome}"]:checked`)?.value || "";

function atualizaResumo() {
  const dia = marcado("dia"), hora = marcado("horario");
  document.getElementById("r-servico").textContent = marcado("servico") || "—";
  document.getElementById("r-dia").textContent = dia ? fmtDiaCurto.format(deIso(dia)).replace(".", "") : "—";
  document.getElementById("r-horario").textContent = hora ? hora.replace(":", "h") : "—";
}

function erroEtapa(id, texto) {
  const etapa = document.getElementById(id);
  etapa.classList.toggle("erro", !!texto);
  etapa.querySelector(".etapa__erro").textContent = texto || "";
  return !texto;
}

agendaForm.addEventListener("change", (e) => {
  if (e.target.name === "dia") montaHorarios(e.target.value);
  if (e.target.name === "servico") erroEtapa("etapa-servico", "");
  if (e.target.name === "dia") erroEtapa("etapa-dia", "");
  if (e.target.name === "horario") erroEtapa("etapa-horario", "");
  agendaStatus.className = "resumo__nota";
  agendaStatus.textContent = notaPadrao;
  atualizaResumo();
});

agendaForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = agendaForm;
  const servico = marcado("servico");
  const dia = marcado("dia");
  const horario = marcado("horario");
  const nome = f.nome.value.trim();

  const okServico = erroEtapa("etapa-servico", servico ? "" : "Escolha um serviço.");
  const okDia = erroEtapa("etapa-dia", dia ? "" : "Escolha um dia.");
  const okHora = erroEtapa("etapa-horario", horario ? "" : dia ? "Escolha um horário." : "Escolha um dia e depois o horário.");
  const campoNome = f.nome.closest(".campo");
  campoNome.classList.toggle("erro", nome.length < 2);
  campoNome.querySelector(".campo__erro").textContent = nome.length < 2 ? "Informe seu nome." : "";

  if (!(okServico && okDia && okHora && nome.length >= 2)) {
    agendaStatus.className = "resumo__nota falha";
    agendaStatus.textContent = "Falta completar o pedido.";
    const primeiro = !okServico ? "#etapa-servico input" : !okDia ? "#etapa-dia input:not(:disabled)" : !okHora ? "#etapa-horario input, #etapa-dia input:not(:disabled)" : "#a-nome";
    const alvo = document.querySelector(primeiro);
    alvo?.closest("fieldset, .campo")?.scrollIntoView({ behavior: reduzMovimento ? "auto" : "smooth", block: "center" });
    alvo?.focus({ preventScroll: true });
    return;
  }

  const obs = f.obs.value.trim();
  const texto =
    "Olá, Dr. Flavio! Gostaria de agendar um horário pelo site.\n\n" +
    `*Serviço:* ${servico}\n` +
    `*Dia:* ${fmtDiaLongo.format(deIso(dia))}\n` +
    `*Horário:* ${horario}\n` +
    `*Nome:* ${nome}` +
    (obs ? `\n*Observação:* ${obs}` : "") +
    "\n\nAguardo a confirmação. Obrigado!";

  window.open(linkWhatsApp(texto), "_blank", "noopener");
  agendaStatus.className = "resumo__nota ok";
  agendaStatus.textContent = "Abrimos o WhatsApp com a mensagem pronta. Toque em enviar para concluir o pedido.";
});

// Cartões de tratamento: "Agendar" já escolhe o serviço
document.querySelectorAll("[data-servico]").forEach((a) =>
  a.addEventListener("click", () => {
    const radio = agendaForm.querySelector(`input[name="servico"][value="${a.dataset.servico}"]`);
    if (radio) { radio.checked = true; radio.dispatchEvent(new Event("change", { bubbles: true })); }
  })
);

montaDias();
atualizaResumo();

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

  // Momento principal: nome entra, o "sorriso" se desenha e a foto se revela
  const arco = document.querySelector(".sorriso path");
  const comprimento = arco.getTotalLength();
  gsap.set(arco, { strokeDasharray: comprimento, strokeDashoffset: comprimento });

  gsap.timeline({ defaults: { ease: "power3.out" } })
    .from(".hero__sobre", { opacity: 0, y: 12, duration: 0.6 })
    .from(".hero__titulo .linha > span", { yPercent: 110, duration: 1, stagger: 0.12 }, "-=0.3")
    .from(".hero__foto .moldura", { clipPath: "inset(100% 0 0 0 round 999px 999px 28px 28px)", duration: 1.2, ease: "power3.inOut" }, 0.1)
    .from(".hero__foto .moldura img", { scale: 1.15, duration: 1.6 }, 0.1)
    .to(arco, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, "-=0.9")
    .from(".hero__lead, .hero__acoes", { opacity: 0, y: 16, duration: 0.7, stagger: 0.1 }, "-=0.7")
    .from(".selo", { opacity: 0, y: 20, duration: 0.7 }, "-=0.5");

  // Fotos da seção Sobre aparecem ao rolar
  gsap.from(".sobre__foto", {
    scrollTrigger: { trigger: ".sobre__fotos", start: "top 80%" },
    opacity: 0, y: 30, duration: 0.8, stagger: 0.12, ease: "power2.out",
  });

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
