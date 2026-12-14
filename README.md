# Site do Dr. Flavio Schvartz Meireles — cirurgião-dentista em Araxá, MG

Site estático (HTML, CSS e JS puros, sem build). Publicado na Vercel a partir da branch `main`: cada commit entra no ar sozinho.

## Estrutura

- `index.html`: página principal (tem um bloco que leva ao agendamento)
- `agendar.html`: página de agendamento (serviço, calendário, horário, prioridade e envio pelo WhatsApp)
- `css/style.css`: visual (cores nas variáveis do `:root`)
- `js/main.js`: WhatsApp, horários do agendamento, carrossel e animações
- `img/fotos/`: fotos do Dr. Flavio (por enquanto, imagens padrão)

## Hospedagem: Cloudflare (Workers com arquivos estáticos)

- `wrangler.jsonc`: o site é a própria pasta do repositório (`assets.directory: "./"`), sem etapa de build.
- `.assetsignore`: o que não vai para o ar (`.git`, `fontes/`, `README.md`, configuração).
- Painel da Cloudflare: **Workers & Pages → Create → Import a repository → samuell2/ipe-odontologia**. Comando de build vazio; comando de deploy `npx wrangler deploy`. Cada envio para a `main` publica sozinho.
- Teste local, sem publicar: `npx wrangler deploy --dry-run`.

## Bibliotecas (todas por CDN, sem instalação nem build)

| Biblioteca | Versão | Para quê |
|---|---|---|
| GSAP + ScrollTrigger | 3 | Animações; o ScrollTrigger liga as animações à rolagem |
| Lenis | 1.3.30 | Rolagem suave no computador (no celular fica a rolagem nativa). Desligado com movimento reduzido |
| Three.js | 0.187.0 | 3D. Já mapeado no `<script type="importmap">` das duas páginas; ainda não há cena no site |
| Swiper | 11 | Carrosséis |

- A "cola" Lenis + GSAP fica em `js/main.js`, logo após `gsap.registerPlugin(ScrollTrigger)`. O Lenis anda no relógio do GSAP e avisa o ScrollTrigger a cada rolagem.
- Links internos (`#sobre`, `#tratamentos`...) deslizam pelo Lenis e param abaixo do topo fixo (`scroll-padding-top`).
- Um bloco com rolagem própria leva `data-lenis-prevent` (ex.: a lista de serviços).
- Para usar o 3D: `<script type="module">import * as THREE from "three"; import { OrbitControls } from "three/addons/controls/OrbitControls.js";</script>`. Ao trocar a versão, troque nos dois endereços do importmap.

## Efeitos guiados pela rolagem (ScrollTrigger)

| Onde | O que acontece | Computador | Celular |
|---|---|---|---|
| Topo | A foto se aproxima e escurece; a logo sobe e some | sim | sim |
| Frase depois da faixa | Cada palavra ganha cor conforme a rolagem | sim | sim |
| Precisão em cada detalhe (`#precisao`) | Dente 3D (Three.js) percorre 6 poses (frente, de cima, de lado, raízes, três quartos, frente) com anéis dourados; as 3 etapas se revezam com a seção parada | seção presa | o dente percorre as poses e as etapas aparecem em lista |
| Primeira consulta | Seção parada, a linha se desenha e cada passo acende | seção presa | lista normal |
| Ícone do topo | O dente é desenhado conforme a página avança e se completa no fim | sim | sim |

- "Computador" = tela com 961 px ou mais (`gsap.matchMedia`). Ao mudar o tamanho da janela, os efeitos trocam sozinhos.
- Com movimento reduzido não há seções presas e o 3D vira a imagem fixa `img/dente-3d.webp`.
- Tratamentos: carrossel de arrastar (Swiper) em todos os tamanhos. A rolagem lateral presa foi retirada a pedido (deixava a navegação lenta).
- Dente 3D: `js/dente3d.js` (módulo, só na página principal) carrega `img/dente.glb` (~560 KB, com cor e sombra dos sulcos em cada vértice) apenas quando a seção se aproxima. O dente persegue a pose da rolagem com amortecimento e flutua de leve; só desenha enquanto a seção está na tela. Sem WebGL, fica a imagem fixa. O modelo é gerado por `fontes/gera-dente-3d.py`.
- Os textos das três etapas estão marcados com `CONFIRMAR` no HTML.

## Logo

A logo foi redesenhada em vetor (`img/logo-dr-flavio.svg`) e aparece no topo da página principal, embutida no `index.html` para ser "desenhada" traço a traço na abertura (bloco "Topo" do `js/main.js`). O dente e cada letra são traços de caneta; as cores ficam no degradê `logo-ouro`.

## O que ainda falta preencher

1. **Fotos do Dr. Flavio**: a foto do topo (fundo inteiro) já é a real: `img/fotos/dr-flavio-1600.webp`/`.jpg` e `dr-flavio-900.webp`/`.jpg` (versão leve para celular), mais `dr-flavio-og.jpg` (prévia ao compartilhar o link). A foto da seção "Tecnologia com propósito" também é real: `dr-flavio-lupa-1600`/`-900` (`.webp` e `.jpg`). Ela aparece com uma animação de lente de aumento; se trocar essa foto, ajuste `ALVO_LUPA` no `js/main.js` para o ponto onde a lente termina antes de abrir a imagem (fração da largura e da altura). As demais ainda são imagens padrão: substitua os arquivos e troque a extensão no `index.html` (procure por `TROCAR`).
   | Arquivo atual | Onde aparece | Formato |
   |---|---|---|
   | `dr-flavio-atendendo.svg` | Seção "Quem vai cuidar de você" (foto grande) | Vertical, 1200 × 1500 px |
   | `dr-flavio-consultorio.svg` | Seção "Quem vai cuidar de você" | Quadrada, 1200 × 1200 px |
   | `consultorio-detalhe.svg` | Seção "Quem vai cuidar de você" | Quadrada, 1200 × 1200 px |

   Use JPG ou WebP com até ~300 KB cada.
2. **CRO**: troque `CRO-MG 00.000` no topo, na seção Sobre e no rodapé (obrigatório pelo Código de Ética do CFO).
3. **Formação e especialização**: na seção Sobre (procure por `a preencher`). Na seção Tecnologia, confirmar os recursos citados (procure por `CONFIRMAR`).
4. **Endereço e mapa**: hoje apontam para a Igreja Matriz de São Domingos, só como exemplo. Troque o endereço, o `src` do `<iframe>` e os dados estruturados no `<head>`.
5. **Convênios, estacionamento e horários** na faixa abaixo do topo e na seção Localização.

## Agendamento pelo site

A pessoa escolhe o serviço numa lista (com a duração de cada um), o dia num calendário mensal e o horário, digita o nome e o site abre o WhatsApp (34) 98859-8223 com a mensagem pronta. Nada é salvo no site; o horário só fica confirmado quando o consultório responder.

No topo da página, a pessoa escolhe **o que precisa**: "Agendar consulta", "Tirar uma dúvida" ou "Sou dentista e quero encaminhar um caso". Cada opção mostra só os campos dela e monta a mensagem certa: a dúvida pede só o texto e o nome; o encaminhamento pede nome do dentista, CRO e paciente (opcionais), procedimentos indicados (opcionais), prioridade e o resumo do caso. Links diretos: `agendar.html?tipo=duvida` e `agendar.html?tipo=encaminhar`. Dá para marcar **mais de um serviço**: o tempo estimado é a soma das durações, e os horários levam essa soma em conta.

No resumo, a **Prioridade** tem três opções: Rotina, Urgente (pede o horário mais próximo) e Emergência. O botão **Emergência** do topo do agendamento e a opção "Emergência" ficam sincronizados; a emergência marca a mensagem como prioridade (começa com "🚨 EMERGÊNCIA") e deixa serviço, dia e horário opcionais; sem eles, a mensagem pede o primeiro horário disponível.

No começo do `js/main.js`, no objeto `CONFIG`, dá para mudar:
- `whatsapp`: número que recebe os pedidos (DDI + DDD, só dígitos)
- `periodos`: períodos de atendimento por dia da semana (0 = domingo … 6 = sábado), por exemplo `[["08:00", "12:00"], ["13:00", "20:00"]]`
- `intervaloMin`: de quanto em quanto tempo sai um horário (hoje, 20 minutos). Só aparecem horários em que o serviço escolhido termina antes do fim do período
- `diasAFrente`: até quantos dias à frente dá para agendar (o calendário bloqueia o resto)
- `antecedenciaHoras`: folga mínima para horários do mesmo dia
- `datasFechadas`: feriados e folgas (`AAAA-MM-DD`)

Os serviços ficam no `agendar.html`, na seção `id="agendar"`; a duração de cada um está no atributo `data-duracao` e no texto ao lado (valores fictícios, confirmar com o Dr. Flavio). Os botões "Agendar" dos cartões de tratamento levam para `agendar.html?servico=...` com o serviço já marcado (o nome precisa ser igual ao `value` do serviço). `agendar.html?prioridade=Emergência` abre com a emergência marcada.

O site não sabe quais horários já estão ocupados: ele mostra a grade fixa do `CONFIG`. Para mostrar a disponibilidade real, seria preciso ligar a uma agenda online (Google Agenda, Calendly etc.).

## Avaliações do Google

A seção `id="avaliacoes"` traz uma cópia de avaliações públicas de 5 estrelas do perfil "Dr. Flávio Meireles | Dentista em Araxá" no Google (nota 5,0 e 215 avaliações em 06/12/2026). Ela não se atualiza sozinha: de tempos em tempos, troque os textos e o total (`data-conta="215"`). Trechos que citavam preço ou criticavam outro profissional foram encurtados com […]. Nomes aparecem só com a inicial do sobrenome.

## Instagram

O perfil `@dtflaviomeireles` aparece na seção Sobre, na Localização, no rodapé das duas páginas e no fim da página de agendamento. Para trocar, procure por `dtflaviomeireles` em `index.html` e `agendar.html`.
