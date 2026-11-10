# Guia de estilo

Inspirado no template Selv (selv.framer.website). Valores medidos no site em 10/11/2026,
pelos estilos computados no navegador. Nenhum texto, imagem ou marca do template foi usado.

## O que foi observado no site de referência

| Item | Valor medido |
|---|---|
| Fundo da página | `#000` com foto escura (capim ao entardecer) |
| Card (vidro) | fundo `rgba(0,0,0,.4)`, `backdrop-filter: blur(10px)` (9 a 20 px), sem borda |
| Brilho do card | `box-shadow: inset 0 0 40px rgba(255,255,255,.2)` (`.15` nos cards internos) |
| Raio dos cards | `40px` (grandes) e `32px` (menores) |
| Navegação | pílula `rgba(0,0,0,.5)`, `blur(16px)`, raio `40px`, brilho interno `24px` `.2`; 72 px de largura |
| Item ativo da navegação | círculo de 56 px, fundo `rgba(255,255,255,.1)`; ícone 24 px branco (inativo: 50%) |
| Botão | pílula, fundo `rgba(0,0,0,.1)`, brilho interno `16px` `rgba(255,255,255,.1)`, 64 px de altura, texto 16 px/500 |
| Fonte | Figtree 400, 500, 600 e 700 |
| Rótulo do card | 18 px, peso 500, branco, centralizado |
| Nome (h1) | 64 px, peso 600, altura de linha 1 |
| Subtítulo (h3) | 32 px, peso 500, altura de linha 1.2 |
| Número de destaque | 100 px, peso 700, altura de linha 1 |
| Texto secundário | `rgba(255,255,255,.5)`; terciário `.75` |
| Entre-letras | normal em todos os textos |
| Tokens de cor do template | `#fff`, `#ffffffbf`, `#ffffff80`, `#ffffff40`, `#ffffff1a`, `#000`, `#0006`, `#00000080`, acento `#ffd020` |
| Avatar | quadrado arredondado, raio de 28% do lado |

## Tokens (em `src/index.css`)

A interface usa só estes tokens. No Tailwind: `text-ink`, `text-ink/75`, `text-muted`,
`bg-ink/10`, `bg-accent`, `text-gain`, `text-loss`, `fill-data-in` etc.

| Token | Escuro (referência) | Claro (derivado) |
|---|---|---|
| `--canvas` (fundo) | `#000` | `#e9e8e4` |
| `--ink` (texto principal) | `#fff` | `#111` |
| `--muted` (texto secundário) | branco 50% | `#111` 62% (contraste AA) |
| `--glass` (card) | preto 40% | branco 45% |
| `--glass-nav` | preto 50% | branco 60% |
| `--glow` (brilho interno) | branco 20% | branco 70% |
| `--tile` (botões, campos) | preto 10% | branco 35% |
| `--accent` | `#ffd020` | `#ffd020` (só como preenchimento, com texto escuro) |
| `--focus` (anel de foco) | `#ffd020` | `#111` |

O tema claro não usa preto nem branco puros e mantém o mesmo acento.

## Dados e gráficos

Separados da paleta neutra, para ficarem bem visíveis. Validados com o script do skill `dataviz`
e com contraste calculado (mínimo de 3:1 para gráficos e 4.5:1 para texto pequeno).

| Uso | Escuro | Claro | Contraste no painel (escuro / claro) |
|---|---|---|---|
| Receitas (`--data-in`) | `#4ade80` | `#15803d` | 11.4 / 5.0 |
| Despesas (`--data-out`) | `#fb7185` | `#e11d48` | 7.4 / 4.7 |
| Investimentos (`--data-inv`) | `#60a5fa` | `#0369a1` | 7.8 / 5.9 |
| Saldo | branco (`--ink`) | `#111` | 19 / 18 |

- Texto colorido usa variantes próprias (`--gain`, `--loss`, `--info`, `--warn`), mais escuras no
  tema claro, para passar de 4.5:1 sobre o vidro.
- Receita e despesa juntas ficam na faixa de alerta para daltonismo (ΔE 7.5 no escuro e 7.8 no
  claro). Por isso nunca dependem só da cor: legenda sempre visível, sinais `+`/`−`, rótulos de
  valor e hachura nas barras de valores previstos.
- As cores do tema escuro ficam acima da faixa de luminosidade sugerida pelo script, de propósito:
  o pedido foi de cores vivas sobre fundo quase preto.
- Gráficos ficam num painel interno quase opaco (`--panel`), com altura mínima de 280 px no
  celular e 360 px no computador, eixos de 12 px e linha do zero marcada.

## Escala

| Item | Valor |
|---|---|
| Raios | card `40px` (celular `32px`), blocos internos `24px`, campos `16px`, botões em pílula |
| Tipografia | h1 48–64 px/600 · título de seção 32–40 px/600 · rótulo 18 px/500 · corpo 16 px/500 · número de destaque 40–72 px/700 |
| Espaço | cards com 20 px (celular) e 32 px (computador) de respiro; 24 px entre cards |
| Alvos de toque | no mínimo 44 px; 36 px só com mouse |
| Animações | 150 a 600 ms, `cubic-bezier(.2,.7,.2,1)`; só `opacity` e `transform`; tudo desligado com `prefers-reduced-motion` |

## Fundo

Gradientes escuros com leve grão, em CSS, no mesmo clima da foto do template, sem usá-la.
Para trocar por uma foto sua: coloque `public/fundo.webp` e descomente a linha `--photo` em
`src/index.css`.
