# Lina Rosa · 85 anos

Convite digital para o aniversário de 85 anos de Lina Rosa — 14 de dezembro de 2026, 19h30, Terraço Morinda (São Luís – MA).

Página estática com animações em GSAP e rolagem suave com Lenis. A confirmação de presença é enviada pelo WhatsApp da família, já com a mensagem preenchida.

## Estrutura

```
index.html            Estrutura da página
assets/               Imagens (buquês) e favicon
css/
  base.css            Variáveis de cor e fonte, reset, utilitários
  components.css      Loader, florais, moldura, botões, navegação
  sections.css        Estilos de cada seção, na ordem da página
  responsive.css      Ajustes para tablet e celular
js/
  main.js             Ponto de entrada: inicializa tudo
  config.js           Dados do evento (data, WhatsApp, local) e utilitários
  animations.js       Loader, entrada do hero e efeitos de rolagem
  smooth-scroll.js    Rolagem suave (Lenis)
  split-text.js       Divide textos em letras para animar
  countdown.js        Contagem regressiva
  calendar.js         Botão "Salvar no celular" (.ics)
  rsvp.js             Formulário de confirmação de presença
  petals.js           Pétalas caindo e chuva de pétalas
  music.js            Música de fundo
```

### Música

`assets/canon-in-d.mp3` — "Canon in D Major" (Pachelbel), gravação de Kevin MacLeod ([incompetech.com](https://incompetech.com)), licenciada sob [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Fonte: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Canon_in_D_Major_(ISRC_USUAN1100301).mp3). O crédito aparece no player do convite (nome do artista, com link para a fonte), como a licença exige.

O iPhone (e a maioria dos navegadores) só toca som depois de um toque da pessoa. Por isso o convite abre com um selo de cera "Toque para abrir": o toque rompe o selo, inicia a música e revela o convite. Se mesmo assim o som for bloqueado, a música começa no próximo toque em qualquer lugar da página.

Para mudar data, horário, local ou o número do WhatsApp, edite `js/config.js` (e os textos correspondentes no `index.html`).

## Envio dos convites (rota oculta)

`/enviar` (ex.: https://linarosa-pi.vercel.app/enviar) é uma página só para quem envia os convites. Não tem link no convite e não aparece em buscadores.

- Digita os nomes (e o WhatsApp, opcional) e a mensagem sai pronta, com os nomes em negrito e o link do convite no final.
- "Enviar no WhatsApp" abre a conversa já escrita; sem telefone, o WhatsApp deixa escolher o contato.
- Lista de convidados com "faltam enviar" e "enviados", e opção de colar vários nomes de uma vez (um por linha, telefone opcional no fim).
- O texto da mensagem pode ser editado (`{nomes}` e `{vocês}`, que vira "você" quando é uma pessoa só).
- Não usa servidor: a lista fica salva no aparelho de quem usa.

Arquivos: `enviar/index.html`, `enviar/enviar.css`, `enviar/enviar.js`.

## Capa de compartilhamento

A imagem que aparece ao compartilhar o link (WhatsApp, Instagram etc.) é `assets/capa.jpg`, gerada a partir de `social/capa.html`. Para regenerá-la depois de mudar a arte, com o servidor local rodando:

```
chrome --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=6000 --screenshot=capa.png http://localhost:8000/social/capa.html
```

e converta `capa.png` para `assets/capa.jpg`.

Se o endereço do site mudar, atualize as URLs `og:url`, `og:image` e `twitter:image` no `index.html`.

## Rodando localmente

Os scripts usam módulos JavaScript, que não funcionam abrindo o arquivo direto. Rode um servidor nesta pasta:

```
python -m http.server
```

e acesse http://localhost:8000.
