# Nova aba "Registo" — Registo rápido com Timeline e Fluxo Guiado


## Resumo
Adicionar uma 4ª aba chamada **Registo** à direita da aba "Hoje", mantendo tudo o que já existe. Esta aba é uma nova experiência de registo diário com menos atrito, timeline visual e fluxo guiado por swipe.

---

## Features

### Calendário no topo
- Mini calendário semanal (igual ao da aba Hoje) para navegar rapidamente entre dias
- Tap num dia anterior para registar nesse dia

### Bloco de Categorias Rápidas
- 6 ícones grandes com label, organizados em grid 3×2:
  - 🌙 **Mood** (cor lilás/azul)
  - 👥 **Social** (cor verde)
  - 📍 **Local** (cor vermelha/coral)
  - 🎬 **Mídia** (cor âmbar)
  - ⚡ **Hábito** (cor esmeralda)
  - 🎯 **Atividades** (cor índigo)
- Cada categoria tem cor distinta e ícone
- Botão "Abrir todas" abaixo do grid para iniciar o fluxo guiado
- Ao tocar numa categoria, abre um **modal de registo rápido**

### Modais de Registo Rápido
- Ao clicar numa categoria, abre modal com o essencial mínimo (ex: Mídia → pesquisa título + nota 1-5)
- Toggle "Aprofundar" no modal que expande campos extra (ex: Mídia → Com quem, Onde, Horas, Atuação, Plot twist, comentário)
- Campo **Hora** em cada registo para posicionar na timeline
- Guardar fecha o modal e adiciona à timeline

### Fluxo Guiado (Swipe)
- Ao clicar em "Registar o dia", abre um carrossel horizontal em fullscreen
- Cada ecrã é uma categoria (Mood → Hábitos → Social → Mídia → Local → Atividades)
- Swipe para avançar entre categorias
- Barra de progresso no topo mostra em que passo estás
- Podes saltar categorias com swipe

### Timeline Vertical
- Abaixo do bloco de categorias, timeline cronológica do dia
- Eventos mais recentes no topo
- Cada bloco tem: hora, ícone da categoria, título, cor de fundo da categoria
- Ao adicionar um novo registo, aparece no topo com animação suave
- Visual tipo linha vertical com pontos nos nós (estilo timeline de app de produtividade)

### Fechar o Dia
- Botão "Fechar o dia" no final da timeline
- Abre ecrã dedicado com animação de transição onde podes:
  - Escrever um comentário final do dia
  - Dar a nota do dia (1-5 estrelas)
  - Selecionar momentos-chave da timeline
  - Adicionar fotos favoritas
- Ao confirmar, é gerado o **Daily Notebook** com:
  - Capa com grid de fotos marcadas como favoritas
  - Timeline com momentos-chave destacados
  - Cor de fundo baseada na nota dada (verde = boa, vermelho = má)

---

## Design

- Fundo marble (#FAF6F1) consistente com o resto da app
- Cards de categoria com cantos arredondados (20px), sombra suave, ícone emoji + label
- Cada categoria tem cor vibrante mas harmoniosa com o tema warm/earthy
- Timeline com linha vertical fina (cor sand), nós circulares coloridos por categoria
- Modais com apresentação "pageSheet" (sobe de baixo), cantos arredondados
- Carrossel guiado com stepper dots no topo e animação de slide
- Ecrã de "fechar dia" com gradiente subtil baseado na nota, estrelas grandes, espaço para fotos

---

## Ecrãs

1. **Aba Registo** (tab principal) — Calendário + Grid categorias + Timeline + Botão fechar dia
2. **Modal de registo rápido** — Por categoria, com toggle "Aprofundar"
3. **Carrossel guiado** — Fullscreen com swipe horizontal entre categorias
4. **Ecrã Fechar o Dia** — Ecrã dedicado com comentário, nota, momentos-chave, fotos → gera Daily Notebook

---

## Ícone da aba
- Ícone da aba: um ícone de "caneta/escrita" (PenLine do Lucide) para representar o registo
