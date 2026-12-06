# Site do Dr. Flavio Schvartz Meireles — cirurgião-dentista em Araxá, MG

Site estático (HTML, CSS e JS puros, sem build). Publicado na Vercel a partir da branch `main`: cada commit entra no ar sozinho.

## Estrutura

- `index.html`: conteúdo da página
- `css/style.css`: visual (cores nas variáveis do `:root`)
- `js/main.js`: WhatsApp, horários do agendamento, carrossel e animações
- `img/fotos/`: fotos do Dr. Flavio (por enquanto, imagens padrão)

## O que ainda falta preencher

1. **Fotos do Dr. Flavio**: substitua os arquivos em `img/fotos/` e troque a extensão no `index.html` (procure por `TROCAR`).
   | Arquivo atual | Onde aparece | Formato |
   |---|---|---|
   | `dr-flavio-retrato.svg` | Topo do site, em destaque | Vertical, 1200 × 1500 px |
   | `dr-flavio-atendendo.svg` | Seção "Quem vai cuidar de você" (foto grande) | Vertical, 1200 × 1500 px |
   | `dr-flavio-consultorio.svg` | Seção "Quem vai cuidar de você" | Quadrada, 1200 × 1200 px |
   | `consultorio-detalhe.svg` | Seção "Quem vai cuidar de você" | Quadrada, 1200 × 1200 px |

   Use JPG ou WebP com até ~300 KB cada. A primeira também aparece no `og:image` (prévia ao compartilhar o link).
2. **CRO**: troque `CRO-MG 00.000` no topo, na seção Sobre e no rodapé (obrigatório pelo Código de Ética do CFO).
3. **Formação e especialização**: na seção Sobre (procure por `a preencher`).
4. **Endereço e mapa**: hoje apontam para a Igreja Matriz de São Domingos, só como exemplo. Troque o endereço, o `src` do `<iframe>` e os dados estruturados no `<head>`.
5. **Convênios, estacionamento e horários** na faixa abaixo do topo e na seção Localização.

## Agendamento pelo site

A pessoa escolhe serviço, dia e horário, digita o nome e o site abre o WhatsApp (34) 98859-8223 com a mensagem pronta. Nada é salvo no site; o horário só fica confirmado quando o consultório responder.

No começo do `js/main.js`, no objeto `CONFIG`, dá para mudar:
- `whatsapp`: número que recebe os pedidos (DDI + DDD, só dígitos)
- `horarios`: horários oferecidos por dia da semana (0 = domingo … 6 = sábado)
- `diasAFrente`: quantos dias aparecem para escolher
- `antecedenciaHoras`: folga mínima para horários do mesmo dia
- `datasFechadas`: feriados e folgas (`AAAA-MM-DD`)

Os serviços ficam no `index.html`, na seção `id="agendar"`. Os botões "Agendar" dos cartões de tratamento usam `data-servico`, que precisa ser igual ao `value` do serviço.

O site não sabe quais horários já estão ocupados: ele mostra a grade fixa do `CONFIG`. Para mostrar a disponibilidade real, seria preciso ligar a uma agenda online (Google Agenda, Calendly etc.).
