# Ipê Odontologia (site de demonstração)

Site estático em HTML, CSS e JavaScript, sem instalação. GSAP (animações) e Swiper (carrossel) vêm por CDN.

## Ver no computador
Dê dois cliques em `index.html`. Para testar como servidor (recomendado), no VS Code instale a extensão **Live Server** e clique em "Go Live".

## Adaptar para um cliente real
1. **Cores e fontes**: variáveis no topo de `css/style.css` (`:root`).
2. **WhatsApp e formulário**: objeto `CONFIG` no topo de `js/main.js`.
   - `whatsapp`: número com 55 + DDD, só dígitos.
   - `web3formsKey`: crie uma chave grátis em https://web3forms.com para receber o formulário por e-mail. Sem chave, o formulário abre o WhatsApp com a mensagem pronta.
3. **Textos, endereço, horários, convênios e equipe**: em `index.html`.
4. **Fotos da equipe**: coloque `helena.webp`, `rafael.webp` e `beatriz.webp` em `img/` (retrato 4:5). Se a foto não existir, aparecem as iniciais.
5. **Mapa**: troque o endereço no `src` do `<iframe>` do mapa. Na demo ele aponta para a Igreja Matriz de São Domingos (Araxá, MG), só como exemplo.
6. **Animação de abertura (escova)**: é o bloco `<section class="cena">` no início do `index.html`, com as cores em `css/style.css` (seção "Cena de abertura") e o movimento em `js/main.js` (bloco "Cena de abertura"). Ela acompanha a rolagem da página; com "reduzir movimento" ativo no aparelho, aparece direto o desenho final, com os dentes limpos. Para tirar, apague a `<section class="cena">`.

## Publicar (grátis)
- **Netlify**: em app.netlify.com, arraste a pasta inteira para "Deploy manually".
- Depois, conecte o domínio `.com.br` registrado no Registro.br.

## Atenção para clínicas odontológicas
O Código de Ética Odontológica (CFO) restringe a publicidade: não divulgar preços, descontos ou formas de pagamento, e sempre informar nome e CRO do responsável técnico. Fotos de antes e depois têm regras próprias. Confirme com o cliente e com o CRO do estado antes de publicar.
