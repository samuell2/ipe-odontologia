/* =========================================================
   Dr. Flavio Schvartz Meireles — interações
   ========================================================= */

// ---- CONFIGURAÇÃO DO CONSULTÓRIO (troque aqui) ----
const CONFIG = {
  // Número com DDI + DDD, só dígitos
  whatsapp: "5534988598223",
  mensagemPadrao: "Olá, Dr. Flavio! Vim pelo site e gostaria de agendar uma consulta.",

  // Períodos de atendimento por dia da semana (0 = domingo ... 6 = sábado). Dia sem períodos = fechado.
  // Os horários são gerados a cada "intervaloMin" minutos dentro de cada período.
  periodos: {
    1: [["08:00", "12:00"], ["13:00", "20:00"]],
    2: [["08:00", "12:00"], ["13:00", "20:00"]],
    3: [["08:00", "12:00"], ["13:00", "20:00"]],
    4: [["08:00", "12:00"], ["13:00", "20:00"]],
    5: [["08:00", "12:00"], ["13:00", "20:00"]],
    6: [["08:00", "13:00"]],
  },
  intervaloMin: 20,         // de quanto em quanto tempo sai um horário
  diasAFrente: 60,          // até quantos dias à frente dá para agendar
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
  if (quadro) quadro.style.setProperty("--pos", `${v}%`);
}
if (quadro && range) {
  range.addEventListener("input", (e) => atualizaComparacao(e.target.value));
  atualizaComparacao(range.value);
}

// ---- Agendamento (só na página agendar.html): serviço, dia e horário viram uma mensagem de WhatsApp ----
const agendaForm = document.getElementById("agenda-form");
if (agendaForm) {
const diasEl = document.getElementById("dias");
const horariosEl = document.getElementById("horarios");
const agendaStatus = document.getElementById("agenda-status");
const notaPadrao = agendaStatus.textContent;

const fmtDiaSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
const fmtDiaLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
const fmtDiaCurto = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const deIso = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };

const paraMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const paraHora = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
// "1h30" -> 90, "50 min" -> 50, "1h" -> 60
const duracaoEmMin = (txt) => {
  const m = /(?:(\d+)\s*h)?\s*(\d+)?/.exec((txt || "").replace("min", "").trim());
  return m ? Number(m[1] || 0) * 60 + Number(m[2] || 0) : 0;
};

// Horários do dia: a cada CONFIG.intervaloMin dentro de cada período, só os que deixam
// o serviço escolhido terminar antes do fim do período, e (hoje) com a antecedência mínima
function horariosDoDia(data, duracao = 0) {
  const periodos = CONFIG.periodos[data.getDay()] || [];
  if (CONFIG.datasFechadas.includes(iso(data))) return [];
  const agora = new Date();
  const ehHoje = iso(data) === iso(agora);
  const minimo = ehHoje ? agora.getHours() * 60 + agora.getMinutes() + CONFIG.antecedenciaHoras * 60 : -1;
  const lista = [];
  periodos.forEach(([ini, fim]) => {
    const fimMin = paraMin(fim);
    for (let t = paraMin(ini); t + Math.max(duracao, CONFIG.intervaloMin) <= fimMin; t += CONFIG.intervaloMin) {
      if (t >= minimo) lista.push(paraHora(t));
    }
  });
  return lista;
}

// Calendário mensal
const calMes = document.getElementById("cal-mes");
const calAnt = document.getElementById("cal-ant");
const calProx = document.getElementById("cal-prox");
const fmtMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
const hoje0 = new Date(); hoje0.setHours(0, 0, 0, 0);
const limite = new Date(hoje0); limite.setDate(hoje0.getDate() + CONFIG.diasAFrente);
let mesVisivel = new Date(hoje0.getFullYear(), hoje0.getMonth(), 1);

function montaDias(direcao = 0) {
  const ano = mesVisivel.getFullYear(), mes = mesVisivel.getMonth();
  const selecionado = marcado("dia");
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  let html = '<span class="calendario__vazio"></span>'.repeat(new Date(ano, mes, 1).getDay());
  for (let n = 1; n <= totalDias; n++) {
    const d = new Date(ano, mes, n);
    const dentro = d >= hoje0 && d <= limite;
    const livre = dentro && horariosDoDia(d).length > 0;
    const ehHoje = iso(d) === iso(hoje0);
    const rotulo = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) + (livre ? "" : ", sem horários");
    html += `<label class="calendario__dia${ehHoje ? " calendario__dia--hoje" : ""}" title="${livre ? "" : "Sem atendimento"}">` +
      `<input type="radio" name="dia" value="${iso(d)}" aria-label="${rotulo}"${livre ? "" : " disabled"}${selecionado === iso(d) ? " checked" : ""}>` +
      `<span>${n}</span></label>`;
  }
  diasEl.innerHTML = html;
  const nomeMes = fmtMes.format(mesVisivel);
  calMes.textContent = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
  calAnt.disabled = ano === hoje0.getFullYear() && mes === hoje0.getMonth();
  calProx.disabled = new Date(ano, mes + 1, 1) > limite;
  if (direcao && window.gsap && !reduzMovimento) {
    gsap.from(diasEl.children, { opacity: 0, x: 18 * direcao, duration: 0.35, stagger: 0.008, ease: "power2.out" });
  }
}
calAnt.addEventListener("click", () => { mesVisivel.setMonth(mesVisivel.getMonth() - 1); montaDias(-1); });
calProx.addEventListener("click", () => { mesVisivel.setMonth(mesVisivel.getMonth() + 1); montaDias(1); });

function montaHorarios(dataIso) {
  const anterior = marcado("horario");
  const duracao = duracaoTotalMin();
  const lista = horariosDoDia(deIso(dataIso), duracao);
  if (!lista.length) {
    horariosEl.innerHTML = duracao > 240
      ? '<p class="horarios__vazio">Os serviços escolhidos somam mais tempo do que cabe num período. Escolha menos serviços ou chame no WhatsApp para combinar.</p>'
      : '<p class="horarios__vazio">Sem horários neste dia para estes serviços. Escolha outro dia.</p>';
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
      hs.map((h) => `<label class="hora"><input type="radio" name="horario" value="${h}"${h === anterior ? " checked" : ""}><span>${h.replace(":", "h")}</span></label>`).join(""))
    .join("");
  if (window.gsap && !reduzMovimento) {
    gsap.from(horariosEl.querySelectorAll(".hora, .horarios__grupo"), { opacity: 0, y: 10, duration: 0.3, stagger: 0.025, ease: "power2.out" });
  }
}

const marcado = (nome) => agendaForm.querySelector(`input[name="${nome}"]:checked`)?.value || "";

// Vários serviços podem ser marcados: o tempo estimado é a soma das durações
const servicosMarcados = () => [...agendaForm.querySelectorAll('input[name="servico"]:checked')];
const formataDuracao = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, "0") : ""}`);
function duracaoTotalMin() {
  return servicosMarcados().reduce((soma, el) => soma + duracaoEmMin(el.dataset.duracao), 0);
}
function duracaoServico() {
  const total = duracaoTotalMin();
  return total ? formataDuracao(total) : "";
}
const listaServicos = (comDuracao) =>
  servicosMarcados().map((el) => (comDuracao ? `${el.value} (${el.dataset.duracao})` : el.value)).join(", ");

function escreve(id, texto) {
  const el = document.getElementById(id);
  if (el.textContent === texto) return;
  el.textContent = texto;
  el.classList.remove("pisca"); void el.offsetWidth; el.classList.add("pisca");
}

function atualizaResumo() {
  const dia = marcado("dia"), hora = marcado("horario");
  const nomes = servicosMarcados().map((el) => el.closest(".servico").querySelector("b").textContent);
  escreve("r-servico", nomes.length ? nomes.join(" + ") : "—");
  escreve("r-tempo", duracaoServico() || "—");
  escreve("r-dia", dia ? fmtDiaCurto.format(deIso(dia)).replace(".", "") : "—");
  escreve("r-horario", hora ? hora.replace(":", "h") : "—");
}

function erroEtapa(id, texto) {
  const etapa = document.getElementById(id);
  etapa.classList.toggle("erro", !!texto);
  etapa.querySelector(".etapa__erro").textContent = texto || "";
  return !texto;
}

// Lista de serviços com a mesma altura do calendário (rola por dentro)
const servicosEl = agendaForm.querySelector(".servicos");
const calendarioEl = document.getElementById("calendario");
function igualaAltura() {
  // No modo "encaminhar" o calendário some; a lista usa a altura do quadro do caso (ou 420 px)
  const caso = document.getElementById("etapa-caso");
  const ref = calendarioEl.offsetHeight || (caso && !caso.hidden ? caso.querySelector(".campos-caso").offsetHeight : 0) || 420;
  servicosEl.style.setProperty("--altura-calendario", `${ref}px`);
  marcaFimLista();
}
function marcaFimLista() {
  servicosEl.classList.toggle("no-fim", servicosEl.scrollTop + servicosEl.clientHeight >= servicosEl.scrollHeight - 4);
}
servicosEl.addEventListener("scroll", marcaFimLista, { passive: true });
if ("ResizeObserver" in window) new ResizeObserver(igualaAltura).observe(calendarioEl);
igualaAltura();

// Prioridade: Rotina, Urgente ou Emergência (o botão do topo e as opções do resumo ficam sincronizados)
const AJUDA_PRIORIDADE = {
  Rotina: "Consulta marcada normalmente.",
  Urgente: "Pede o horário mais próximo possível.",
  "Emergência": "Serviço, dia e horário viram opcionais.",
};
let emergencia = false;
let modo = "agendar";   // agendar | duvida | encaminhar
const btnEmergencia = document.getElementById("btn-emergencia");
const ajudaEmergencia = document.getElementById("emergencia-ajuda");
const ajudaPadrao = ajudaEmergencia.textContent;

function definePrioridade(valor, animar = true) {
  const radio = agendaForm.querySelector(`input[name="prioridade"][value="${valor}"]`);
  if (radio && !radio.checked) radio.checked = true;
  emergencia = valor === "Emergência";
  btnEmergencia.setAttribute("aria-pressed", String(emergencia));
  agendaForm.classList.toggle("agenda-form--emergencia", emergencia);
  ajudaEmergencia.textContent = emergencia
    ? "Emergência marcada. Serviço, dia e horário são opcionais: sem eles, pedimos o primeiro horário possível."
    : ajudaPadrao;
  document.getElementById("prioridade-ajuda").textContent = AJUDA_PRIORIDADE[valor];
  const textoEnviar = modo !== "agendar" ? TEXTOS_MODO[modo].enviar : emergencia ? "Enviar emergência pelo WhatsApp" : "Enviar pedido pelo WhatsApp";
  document.getElementById("txt-enviar").textContent = textoEnviar;
  ["etapa-servico", "etapa-dia", "etapa-horario"].forEach((id) => erroEtapa(id, ""));
  agendaStatus.className = "resumo__nota";
  agendaStatus.textContent = notaPadrao;
  if (animar && emergencia && window.gsap && !reduzMovimento) {
    gsap.fromTo(".emergencia", { x: -6 }, { x: 0, duration: 0.5, ease: "elastic.out(1.2, 0.3)" });
  }
}
btnEmergencia.addEventListener("click", () => definePrioridade(emergencia ? "Rotina" : "Emergência"));

// Tipo de contato: agendar consulta, tirar dúvida ou dentista encaminhando um caso.
// Cada elemento com data-modo="..." só aparece nos modos listados.
const TEXTOS_MODO = {
  agendar:    { tipo: "Consulta", servicos: "Serviços", dica: "escolha um ou mais", nome: "Seu nome", enviar: "Enviar pedido pelo WhatsApp" },
  duvida:     { tipo: "Dúvida", servicos: "Serviços", dica: "", nome: "Seu nome", enviar: "Enviar dúvida pelo WhatsApp" },
  encaminhar: { tipo: "Encaminhamento", servicos: "Procedimentos indicados", dica: "(opcional)", nome: "Seu nome (dentista)", enviar: "Encaminhar caso pelo WhatsApp" },
};
function defineModo(novo) {
  modo = novo;
  const radio = agendaForm.querySelector(`input[name="tipo"][value="${novo}"]`);
  if (radio && !radio.checked) radio.checked = true;
  agendaForm.querySelectorAll("[data-modo]").forEach((el) => { el.hidden = !el.dataset.modo.split(" ").includes(novo); });
  agendaForm.dataset.modoAtivo = novo;
  const t = TEXTOS_MODO[novo];
  document.getElementById("r-tipo").textContent = t.tipo;
  document.getElementById("servico-titulo").textContent = t.servicos;
  document.getElementById("r-servico-rotulo").textContent = t.servicos;
  document.getElementById("servico-dica").textContent = t.dica;
  document.getElementById("nome-rotulo").textContent = t.nome;
  document.getElementById("a-nome").autocomplete = novo === "encaminhar" ? "off" : "name";
  if (novo === "duvida" && emergencia) definePrioridade("Rotina", false);
  ["etapa-servico", "etapa-dia", "etapa-horario"].forEach((id) => erroEtapa(id, ""));
  agendaForm.querySelectorAll(".campo.erro").forEach((c) => { c.classList.remove("erro"); c.querySelector(".campo__erro").textContent = ""; });
  document.getElementById("txt-enviar").textContent = emergencia && novo === "agendar" ? "Enviar emergência pelo WhatsApp" : t.enviar;
  agendaStatus.className = "resumo__nota";
  agendaStatus.textContent = notaPadrao;
  igualaAltura();
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}

// Ao digitar, some o aviso de erro daquele campo
agendaForm.addEventListener("input", (e) => {
  const campo = e.target.closest(".campo.erro");
  if (campo) { campo.classList.remove("erro"); campo.querySelector(".campo__erro").textContent = ""; }
});

agendaForm.addEventListener("change", (e) => {
  if (e.target.name === "tipo") { defineModo(e.target.value); return; }
  if (e.target.name === "prioridade") { definePrioridade(e.target.value); return; }
  if (e.target.name === "dia") montaHorarios(e.target.value);
  if (e.target.name === "servico" && marcado("dia")) montaHorarios(marcado("dia"));
  if (e.target.name === "dia" || e.target.name === "servico") erroEtapa("etapa-horario", "");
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
  const servicos = servicosMarcados();
  const dia = marcado("dia");
  const horario = marcado("horario");
  const nome = f.nome.value.trim();
  const erroCampo = (campo, texto) => {
    const c = campo.closest(".campo");
    c.classList.toggle("erro", !!texto);
    c.querySelector(".campo__erro").textContent = texto || "";
    return !texto;
  };
  const falhou = (alvo) => {
    agendaStatus.className = "resumo__nota falha";
    agendaStatus.textContent = "Falta completar o pedido.";
    const bloco = alvo?.closest("fieldset, .campo");
    if (bloco && window.lenis) window.lenis.scrollTo(bloco, { offset: -Math.max(100, (innerHeight - bloco.offsetHeight) / 2) });
    else bloco?.scrollIntoView({ behavior: reduzMovimento ? "auto" : "smooth", block: "center" });
    alvo?.focus({ preventScroll: true });
  };
  const okNome = erroCampo(f.nome, nome.length < 2 ? "Informe seu nome." : "");
  let texto = "";

  if (modo === "duvida") {
    const duvida = f.duvida.value.trim();
    const okDuvida = erroCampo(f.duvida, duvida.length < 5 ? "Escreva sua dúvida." : "");
    if (!okDuvida) return falhou(f.duvida);
    if (!okNome) return falhou(f.nome);
    texto = "Olá, Dr. Flavio! Vim pelo site e tenho uma dúvida.\n\n" +
      `*Dúvida:* ${duvida}\n` +
      `*Nome:* ${nome}` +
      "\n\nObrigado!";
  } else if (modo === "encaminhar") {
    const caso = f.caso.value.trim();
    const okCaso = erroCampo(f.caso, caso.length < 5 ? "Descreva o caso." : "");
    if (!okNome) return falhou(f.nome);
    if (!okCaso) return falhou(f.caso);
    const prioridade = marcado("prioridade") || "Rotina";
    const cro = f.cro.value.trim(), paciente = f.paciente.value.trim();
    texto = (prioridade === "Emergência" ? "🚨 *EMERGÊNCIA* 🚨\n" : "") +
      "Olá, Dr. Flavio! Sou dentista e gostaria de encaminhar um caso.\n\n" +
      `*Dentista:* ${nome}${cro ? ` (${cro})` : ""}\n` +
      (paciente ? `*Paciente:* ${paciente}\n` : "") +
      `*Prioridade:* ${prioridade}\n` +
      (servicos.length ? `*Procedimentos indicados:* ${listaServicos(false)}\n` : "") +
      `*Resumo do caso:* ${caso}` +
      "\n\nPosso enviar exames e radiografias por aqui. Obrigado!";
  } else {
    const okServico = emergencia || erroEtapa("etapa-servico", servicos.length ? "" : "Escolha pelo menos um serviço.");
    const okDia = emergencia || erroEtapa("etapa-dia", dia ? "" : "Escolha um dia.");
    const okHora = emergencia || erroEtapa("etapa-horario", horario ? "" : dia ? "Escolha um horário." : "Escolha um dia e depois o horário.");
    if (!(okServico && okDia && okHora && okNome)) {
      const primeiro = !okServico ? "#etapa-servico input" : !okDia ? "#etapa-dia input:not(:disabled)" : !okHora ? "#etapa-horario input, #etapa-dia input:not(:disabled)" : "#a-nome";
      return falhou(document.querySelector(primeiro));
    }
    const obs = f.obs.value.trim();
    const prioridade = marcado("prioridade") || "Rotina";
    const linhaServico = servicos.length > 1
      ? `*Serviços:* ${listaServicos(true)}\n*Tempo estimado:* ${duracaoServico()}\n`
      : servicos.length ? `*Serviço:* ${listaServicos(true)}\n` : "";
    const linhaDia = dia ? `*Dia:* ${fmtDiaLongo.format(deIso(dia))}\n` : "";
    const linhaHora = horario ? `*Horário:* ${horario}\n` : "";
    texto = emergencia
      ? "🚨 *EMERGÊNCIA* 🚨\n" +
        "Olá, Dr. Flavio! Estou com uma emergência odontológica e preciso de atendimento o quanto antes.\n\n" +
        linhaServico +
        (dia || horario ? `${linhaDia}${linhaHora}` : "*Dia e horário:* o primeiro disponível\n") +
        `*Nome:* ${nome}` +
        (obs ? `\n*O que aconteceu:* ${obs}` : "") +
        "\n\nAguardo retorno com urgência. Obrigado!"
      : "Olá, Dr. Flavio! Gostaria de agendar um horário pelo site.\n\n" +
        (prioridade === "Urgente" ? "*Prioridade:* Urgente (gostaria do horário mais próximo possível)\n" : "*Prioridade:* Rotina\n") +
        linhaServico + linhaDia + linhaHora +
        `*Nome:* ${nome}` +
        (obs ? `\n*Observação:* ${obs}` : "") +
        "\n\nAguardo a confirmação. Obrigado!";
  }

  window.open(linkWhatsApp(texto), "_blank", "noopener");
  agendaStatus.className = "resumo__nota ok";
  agendaStatus.textContent = "Abrimos o WhatsApp com a mensagem pronta. Toque em enviar para concluir o pedido.";
});

// Link vindo da página principal: ?servico=Clareamento ou ?prioridade=Emergência
const params = new URLSearchParams(location.search);
params.getAll("servico").forEach((valor) => {
  const caixa = [...agendaForm.querySelectorAll('input[name="servico"]')].find((r) => r.value === valor);
  if (caixa) caixa.checked = true;
});
const tipoUrl = params.get("tipo");
defineModo(TEXTOS_MODO[tipoUrl] ? tipoUrl : "agendar");
const prioridadeUrl = params.get("prioridade");
if (prioridadeUrl && AJUDA_PRIORIDADE[prioridadeUrl]) definePrioridade(prioridadeUrl, false);

montaDias();
atualizaResumo();
} // fim do agendamento

// ---- Lupa: animação que revela a foto da seção Tecnologia (só na página principal) ----
const tecFoto = document.getElementById("tec-foto");
const tecImg = tecFoto?.querySelector(".tec__img");
const lupa = document.getElementById("lupa");
const lupaImg = lupa?.querySelector(".lupa__img");
const ALVO_LUPA = { x: 0.478, y: 0.335 };   // onde a lente termina antes de abrir a foto (os óculos-lupa)
const lente = { x: 0.3, y: 0.8, z: 2.2 };

function posicionaLupa() {
  const W = tecFoto.clientWidth, H = tecFoto.clientHeight;
  const D = lupa.offsetWidth, dentro = lupa.clientWidth;
  lupa.style.left = `${lente.x * W - D / 2}px`;
  lupa.style.top = `${lente.y * H - D / 2}px`;
  lupaImg.style.width = `${W * lente.z}px`;
  lupaImg.style.height = `${H * lente.z}px`;
  lupaImg.style.transform = `translate(${dentro / 2 - lente.x * W * lente.z}px, ${dentro / 2 - lente.y * H * lente.z}px)`;
}
function carregaLupa() { lupaImg.src = tecImg.currentSrc || tecImg.src; posicionaLupa(); }
if (tecFoto) {
  if (tecImg.complete && tecImg.naturalWidth) carregaLupa(); else tecImg.addEventListener("load", carregaLupa, { once: true });
  window.addEventListener("resize", posicionaLupa, { passive: true });
}

// ---- Bibliotecas externas (carregadas com defer) ----
window.addEventListener("DOMContentLoaded", () => {
  const existe = (s) => document.querySelector(s);   // cada página tem só parte dos blocos
  // Carrossel de tratamentos (no computador, com animação, vira rolagem lateral: bloco "Tratamentos" abaixo)
  let swiperTrat = null;
  const ligaSwiperTrat = () => {
    if (!window.Swiper || !existe(".tratamentos__swiper") || swiperTrat) return;
    swiperTrat = new Swiper(".tratamentos__swiper", {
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
  };
  const desligaSwiperTrat = () => { swiperTrat?.destroy(true, true); swiperTrat = null; };
  if (!window.gsap || !window.ScrollTrigger || reduzMovimento) ligaSwiperTrat();

  // Carrossel de avaliações
  if (window.Swiper && existe(".avaliacoes__swiper")) {
    new Swiper(".avaliacoes__swiper", {
      slidesPerView: 1.08,
      spaceBetween: 16,
      grabCursor: true,
      autoHeight: false,
      keyboard: { enabled: true, onlyInViewport: true },
      a11y: { prevSlideMessage: "Avaliação anterior", nextSlideMessage: "Próxima avaliação" },
      navigation: { prevEl: "#aval-prev", nextEl: "#aval-next" },
      pagination: { el: ".avaliacoes__paginacao", clickable: true },
      autoplay: reduzMovimento ? false : { delay: 6000, pauseOnMouseEnter: true, disableOnInteraction: true },
      speed: reduzMovimento ? 0 : 600,
      breakpoints: {
        700: { slidesPerView: 1.6, spaceBetween: 20 },
        1100: { slidesPerView: 2.05, spaceBetween: 22 },
      },
    });
  }

  if (!window.gsap || reduzMovimento) {          // sem animação: tudo aparece no lugar, sem lente
    document.documentElement.classList.remove("anima");
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // ---- Rolagem suave (Lenis) sincronizada com o GSAP ----
  // No celular a rolagem continua a nativa (syncTouch desligado); com movimento reduzido nem chega aqui.
  if (window.Lenis) {
    const lenis = new Lenis({
      lerp: 0.1,
      allowNestedScroll: true,                                      // listas com rolagem própria continuam rolando
    });
    window.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);                 // 1. cada rolagem avisa o ScrollTrigger
    gsap.ticker.add((time) => lenis.raf(time * 1000));        // 2. o Lenis anda no relógio do GSAP
    gsap.ticker.lagSmoothing(0);                              // 3. sem atraso artificial

    // Links internos (#sobre, #tratamentos...) deslizam pelo Lenis, parando abaixo do topo fixo (scroll-padding-top)
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href*="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const alvo = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!alvo) return;
      e.preventDefault();
      lenis.scrollTo(alvo);
      history.pushState(null, "", url.hash);
    });
  }

  /* Regras para as animações não brigarem entre si:
     1. Cada elemento tem no máximo UMA animação mexendo em cada propriedade (x, y, scale, opacity).
     2. O estado inicial é aplicado na hora (antes de o elemento aparecer na tela), nunca dentro do onEnter.
     3. Elementos que entram juntos são revelados em lote, na ordem em que aparecem no texto. */
  const ordemDoc = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  function revela(seletor, de = { y: 28 }, { start = "top 90%", duration = 0.7, stagger = 0.08, ease = "power3.out" } = {}) {
    const els = gsap.utils.toArray(seletor);
    if (!els.length) return;
    gsap.set(els, { autoAlpha: 0, ...de });
    const ate = { autoAlpha: 1, duration, stagger, ease, overwrite: true };
    Object.keys(de).forEach((p) => { ate[p] = p === "scale" ? 1 : 0; });
    ScrollTrigger.batch(els, {
      start, once: true,
      onEnter: (lote) => {
        // Quem já passou da tela (a pessoa pulou para uma seção mais abaixo) vai direto para o lugar;
        // só o que está visível anima, em sequência. Assim nada "atrasa" nem chega fora de ordem.
        const naTela = [], passou = [];
        lote.forEach((el) => (el.getBoundingClientRect().bottom < 0 ? passou : naTela).push(el));
        if (passou.length) gsap.set(passou, { ...ate, duration: 0, stagger: 0 });
        if (naTela.length) gsap.to(naTela.sort(ordemDoc), ate);
      },
    });
  }

  if (existe(".hero")) {
    // ---- Topo: a foto se aproxima e a logo é "desenhada" traço a traço ----
    // Cada traço começa escondido (tracejado do tamanho do traço) e o tracejado corre até revelar a linha.
    // A ponta arredondada apareceria como um ponto antes de começar, por isso cada traço também fica invisível até a vez dele.
    const preparaTraco = (el) => {
      const comp = el.getTotalLength();
      gsap.set(el, { strokeDasharray: comp + 1, strokeDashoffset: comp + 1, autoAlpha: 0 });
      return el;
    };
    const desenha = (tl, els, duracao, inicio, intervalo = 0) => {
      els.forEach((el, n) => {
        const t = inicio + n * intervalo;
        tl.set(el, { autoAlpha: 1 }, t).to(el, { strokeDashoffset: 0, duration: duracao, ease: "power1.inOut" }, t);
      });
    };
    const dente = gsap.utils.toArray(".logo__dente .logo__traco").map(preparaTraco);
    const letras = gsap.utils.toArray(".logo__nome .logo__letra").map(preparaTraco);
    const sobrenome = gsap.utils.toArray(".logo__sobrenome .logo__letra").map(preparaTraco);
    gsap.set(".logo__ponto", { scale: 0, transformOrigin: "50% 50%" });

    const abertura = gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".hero__fundo img", { scale: 1.18, autoAlpha: 0, duration: 1.8, ease: "power2.out" }, 0)
      .from(".hero__sobre", { autoAlpha: 0, y: 14, duration: 0.6 }, 0.2);
    // 1) o dente: coroa, cúspide, raízes e o risquinho de brilho
    desenha(abertura, dente.slice(0, 1), 1.1, 0.4);
    desenha(abertura, dente.slice(1, 2), 0.7, 1.15);
    desenha(abertura, dente.slice(2, 3), 1.2, 1.5);
    desenha(abertura, dente.slice(3), 0.3, 2.4);
    // 2) o nome, letra por letra, como escrito à mão
    desenha(abertura, letras, 0.42, 1.2, 0.075);
    abertura.to(".logo__ponto", { scale: 1, duration: 0.25, ease: "back.out(3)" }, 1.2 + 2 * 0.075 + 0.3);
    // 3) o sobrenome, mais rápido
    desenha(abertura, sobrenome, 0.3, 2.5, 0.06);
    // 4) brilho que atravessa a logo quando termina
    abertura.fromTo(".logo", { filter: "drop-shadow(0 0 0 rgba(241,226,201,0))" },
      { filter: "drop-shadow(0 0 14px rgba(241,226,201,.45))", duration: 0.5, yoyo: true, repeat: 1, ease: "sine.inOut" }, 3.2)
      .set(".logo", { clearProps: "filter" })
      .from(".hero__lead, .hero__acoes, .hero__cro", { autoAlpha: 0, y: 18, duration: 0.7, stagger: 0.1 }, 2.6)
      .from(".hero__rolar", { autoAlpha: 0, duration: 0.6 }, 3.2);
    // O topo começa escondido pelo CSS (classe "anima") para não piscar antes da animação
    gsap.set(".hero__fundo, .hero__conteudo", { visibility: "visible" });

    // Parallax do topo: a foto (img) e o bloco de texto (contêiner) — elementos diferentes dos animados acima
    gsap.to(".hero__fundo", {
      yPercent: 10, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });
    gsap.to(".hero__conteudo", {
      y: -60, autoAlpha: 0.2, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "center top+=30%", end: "bottom top", scrub: true },
    });

    // Saída do topo: a foto se aproxima e escurece; a logo sobe, diminui e some (cada um num elemento próprio)
    const saida = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
    gsap.to(".hero__fundo picture", { scale: 1.12, transformOrigin: "50% 30%", ease: "none", scrollTrigger: saida });
    gsap.fromTo(".hero__veu", { opacity: 0 }, { opacity: 0.6, ease: "none", scrollTrigger: saida });
    gsap.to(".hero__titulo--logo", {
      y: -90, scale: 0.9, autoAlpha: 0, transformOrigin: "0% 100%", ease: "power1.in",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "55% top", scrub: true },
    });
  }

  // ---- Ícone do topo: o dente vai sendo desenhado conforme a página avança e se completa no fim ----
  if (existe(".marca__traco")) {
    gsap.set(".marca__traco", { attr: { "stroke-dasharray": "1 2", "stroke-dashoffset": 1 } });   // traço do tamanho do contorno, escondido
    gsap.set(".marca__dente", { opacity: 0.28 });
    gsap.timeline({ scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.4, refreshPriority: -1 } })   // calcula por último, depois das seções presas
      .to(".marca__traco", { attr: { "stroke-dashoffset": 0 }, duration: 0.94, ease: "none" })
      .to(".marca__dente", { opacity: 1, duration: 0.06, ease: "none" });
  }

  // ---- Frase: cada palavra ganha cor conforme a rolagem ----
  if (existe(".frase__texto")) {
    const texto = document.querySelector(".frase__texto");
    const palavras = [];
    const quebra = (no) => [...no.childNodes].forEach((n) => {
      if (n.nodeType !== Node.TEXT_NODE) return quebra(n);
      const pedacos = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) return pedacos.append(p);
        const span = document.createElement("span");
        span.className = "frase__palavra";
        span.textContent = p;
        pedacos.append(span);
        palavras.push(span);
      });
      n.replaceWith(pedacos);
    });
    quebra(texto);
    gsap.set(palavras, { color: "#D5C8B6" });
    gsap.to(palavras, {
      color: (i, el) => (el.closest("em") ? "#9C6535" : "#1F3A32"), ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: texto, start: "top 82%", end: "bottom 42%", scrub: 0.5 },
    });
  }

  const mm = gsap.matchMedia();

  // ---- Tratamentos: no computador, a seção fica parada e os cartões andam para o lado ----
  if (existe(".tratamentos__swiper")) {
    mm.add({ mesa: "(min-width: 961px)", toque: "(max-width: 960px)" }, (ctx) => {
      if (ctx.conditions.toque) { ligaSwiperTrat(); return desligaSwiperTrat; }
      const secao = document.querySelector(".tratamentos");
      const caixa = secao.querySelector(".tratamentos__swiper");
      const trilho = secao.querySelector(".swiper-wrapper");
      secao.classList.add("tratamentos--lateral");
      const distancia = () => Math.max(0, trilho.scrollWidth - trilho.clientWidth);
      const st = gsap.to(trilho, {
        x: () => -distancia(), ease: "none",
        scrollTrigger: {
          trigger: secao, pin: true, scrub: 0.6, invalidateOnRefresh: true,
          start: () => (secao.offsetHeight < window.innerHeight - 90 ? "center center+=40" : "top 80px"),
          end: () => "+=" + distancia(),
        },
      }).scrollTrigger;
      // Quem navega pelo teclado: ao focar um cartão fora da tela, a página rola até ele aparecer
      const foco = (e) => {
        const cartao = e.target.closest(".trat");
        if (!cartao) return;
        caixa.scrollLeft = 0;
        const p = gsap.utils.clamp(0, 1, (cartao.offsetLeft + cartao.offsetWidth - trilho.clientWidth + 24) / (distancia() || 1));
        const alvo = st.start + p * (st.end - st.start);
        if (window.lenis) window.lenis.scrollTo(alvo, { immediate: true }); else window.scrollTo(0, alvo);
      };
      secao.addEventListener("focusin", foco);
      return () => {
        secao.classList.remove("tratamentos--lateral");
        secao.removeEventListener("focusin", foco);
      };
    });
  }

  // ---- Primeira consulta: no computador, a seção fica parada, a linha se desenha e cada passo acende ----
  if (existe(".passos__trilho")) {
    mm.add("(min-width: 961px)", () => {
      const secao = document.querySelector(".passos");
      const itens = gsap.utils.toArray(".passos__lista li");
      const acende = (p) => itens.forEach((li, i) => li.classList.toggle("aceso", p >= i / (itens.length - 1) - 0.001));
      secao.classList.add("passos--rolagem");
      acende(0);
      gsap.timeline({
        onUpdate() { acende(this.progress()); },
        scrollTrigger: { trigger: secao, start: "center center", end: "+=900", pin: true, scrub: 0.6 },
      }).fromTo(".passos__linha", { scaleX: 0 }, { scaleX: 1, ease: "none" });
      return () => {
        secao.classList.remove("passos--rolagem");
        itens.forEach((li) => li.classList.remove("aceso"));
      };
    });
  }

  // ---- Textos de todas as seções (rótulos, títulos, parágrafos, listas) ----
  revela([
    ".rotulo", ".secao h2", ".secao__cabeca p", ".agendar__cabeca > p:last-child",
    ".sobre__texto > p", ".sobre__dados > div",
    ".tec__texto > p", ".tec__lista li",
    ".comparar__texto p",
    ".nota", ".avaliacoes__resumo > .botao", ".avaliacoes__resumo .carrossel-nav", ".avaliacoes__nota",
    ".duvidas details",
    ".local address", ".local__dados > div", ".local__info .botao",
    ".agendar__cabeca h1", ".agendar-cta__acoes", ".agendar-cta__outros", ".agendar-cta__passos li", ".sobre__acoes", ".contato-rapido p",
  ].join(", "));
  revela(".faixa li", { y: 16 }, { start: "top 98%", duration: 0.5 });
  revela(".passos__lista li", { y: 24 }, { stagger: 0.15 });

  // ---- Fotos da seção Sobre (sem parallax: era ele que deslocava as fotos) ----
  revela(".sobre__foto", { y: 40, scale: 0.96 }, { duration: 0.9, stagger: 0.12 });

  // ---- Cartões ----
  revela(".trat", { y: 40 });
  revela(".avaliacao", { y: 40 }, { stagger: 0.12 });

  // ---- Agendamento ----
  revela(".agenda-form__passos, .resumo", { y: 40 }, { duration: 0.8, stagger: 0.15 });
  if (existe(".servicos")) {
    // A lista de serviços rola por dentro: revela todos de uma vez, a partir da própria lista
    gsap.set(".servico", { autoAlpha: 0, x: -24 });
    ScrollTrigger.create({
      trigger: ".servicos", start: "top 97%", once: true,
      onEnter: () => gsap.to(".servico", { autoAlpha: 1, x: 0, duration: 0.45, stagger: 0.05, ease: "power2.out", overwrite: true }),
    });
    // O calendário aparece inteiro (revelar linha por linha deixava metade dele escondida)
  if (existe(".calendario")) {
    gsap.set(".calendario__dias > *", { autoAlpha: 0, scale: 0.6 });
    ScrollTrigger.create({
      trigger: ".calendario", start: "top 92%", once: true,
      onEnter: () => gsap.to(".calendario__dias > *", { autoAlpha: 1, scale: 1, duration: 0.35, stagger: 0.012, ease: "back.out(2)", overwrite: true }),
    });
  }
  }

  if (existe(".nota")) {
    // ---- Avaliações: números contam e estrelas acendem (estado inicial aplicado já) ----
    const contadores = gsap.utils.toArray("[data-conta]");
    contadores.forEach((el) => { el.textContent = Number(el.dataset.casas || 0) ? "0,0" : "0"; });
    gsap.set(".nota__estrelas svg", { scale: 0, rotation: -90 });
    gsap.set(".avaliacao__estrelas svg", { scale: 0 });
    ScrollTrigger.create({
      trigger: ".nota",
      start: "top 90%",
      once: true,
      onEnter: () => {
        contadores.forEach((el) => {
          const alvo = Number(el.dataset.conta), casas = Number(el.dataset.casas || 0);
          const n = { v: 0 };
          gsap.to(n, { v: alvo, duration: 1.4, ease: "power2.out", onUpdate: () => { el.textContent = n.v.toFixed(casas).replace(".", ","); } });
        });
        gsap.to(".nota__estrelas svg", { scale: 1, rotation: 0, duration: 0.5, stagger: 0.12, ease: "back.out(2.5)", delay: 0.2 });
      },
    });
    ScrollTrigger.create({
      trigger: ".avaliacoes__swiper",
      start: "top 88%",
      once: true,
      onEnter: () => gsap.to(".avaliacao__estrelas svg", { scale: 1, duration: 0.35, stagger: 0.03, ease: "back.out(3)", delay: 0.4 }),
    });
  }

  if (tecFoto) {
    // ---- Lupa: a lente percorre a foto como um holofote, para nos óculos e a imagem se abre a partir dali ----
    const raioFoco = () => (lupa.offsetWidth / tecFoto.clientWidth) * 50 + 6;
    const recorte = (r) => `circle(${r}% at ${lente.x * 100}% ${lente.y * 100}%)`;
    gsap.set(tecImg, { clipPath: "circle(0% at 30% 80%)" });
    gsap.set(lupa, { scale: 0, autoAlpha: 0 });
    ScrollTrigger.create({
      trigger: tecFoto,
      start: "top 65%",
      once: true,
      onEnter: () => {
        const foco = { r: 0 };
        const atualiza = () => { posicionaLupa(); gsap.set(tecImg, { clipPath: recorte(foco.r) }); };
        posicionaLupa();
        gsap.timeline({ onUpdate: atualiza, onComplete: () => gsap.set(tecImg, { clearProps: "clipPath" }) })
          .to(lupa, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(1.8)" }, 0)
          .to(foco, { r: raioFoco(), duration: 0.5, ease: "power2.out" }, 0)
          .to(lente, { x: 0.72, y: 0.8, duration: 0.8, ease: "sine.inOut" }, 0.35)
          .to(lente, { x: 0.22, y: 0.42, duration: 0.85, ease: "sine.inOut" })
          .to(lente, { x: ALVO_LUPA.x, y: ALVO_LUPA.y, duration: 0.7, ease: "power3.out" })
          .fromTo(lupaImg, { filter: "blur(3px)" }, { filter: "blur(0px)", duration: 0.5 }, "-=0.3")
          .fromTo(".lupa__mira", { rotation: -120 }, { rotation: 0, duration: 0.6, ease: "power3.out" }, "<")
          .to(foco, { r: 150, duration: 1.1, ease: "power2.inOut" }, "+=0.15")
          .to(lupa, { scale: 1.6, autoAlpha: 0, duration: 0.6, ease: "power2.in" }, "<");
      },
    });
  }

  if (existe(".mapa")) {
    // ---- Mapa se abre de cima para baixo ----
    gsap.from(".mapa", {
      scrollTrigger: { trigger: ".mapa", start: "top 88%", once: true },
      clipPath: "inset(0 0 100% 0 round 28px)", duration: 1.1, ease: "power3.inOut",
    });
  }

  // Recalcula as posições quando fontes e imagens terminam de carregar (mudam a altura da página)
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());
  // ...e sempre que a altura da página mudar depois disso (ex.: blocos que aparecem ou somem no agendamento)
  let esperaRefresh;
  new ResizeObserver(() => {
    clearTimeout(esperaRefresh);
    esperaRefresh = setTimeout(() => ScrollTrigger.refresh(), 150);
  }).observe(document.body);

  if (quadro) {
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
  }
});
