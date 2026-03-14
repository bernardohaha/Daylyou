# Redesign da aba Perfil — Dashboard pessoal com insights

## Features

- **Header com avatar emoji** — Toca no avatar para escolher um emoji que te representa; mostra o teu nome (editável), streak de dias consecutivos e total de entradas
- **Toggle Semana / Mês** — Alterna entre visão semanal e mensal; todos os insights e números atualizam-se em conformidade
- **Bloco de Estatísticas** — 3 cartões com notebooks registados, total de entradas e streak atual
- **Insight: Hábitos** — Barra de progresso por hábito mostrando % de conclusão no período; frase contextual tipo "Completaste 72% dos hábitos esta semana"; melhor streak visível
- **Insight: Multimédia** — Contagem por tipo (filmes, séries, podcasts, livros) no período; destaque do item com melhor nota
- **Insight: Social** — Top 3 pessoas com quem mais estiveste no período; contagem de interações
- **Insight: Novidades** — Contagem de novas experiências no período, agrupadas por categoria; frase motivacional tipo "Experimentaste 5 coisas novas este mês"
- **Highlights com feed de memórias** — Contadores de momentos favoritos (⭐) e dias fechados no período; botão "Ver memórias" que abre lista cronológica dos momentos marcados como highlight e dos dias fechados

## Design

- Scroll vertical com fundo creme/marble consistente com a app
- Header com avatar circular grande (emoji seleccionável via modal), nome editável e badges de streak/entradas
- Toggle semana/mês como pill selector elegante no topo, com cores quentes (castanho/dourado)
- Cada bloco de insight é um cartão arredondado com ícone da categoria, mini gráfico simplificado (barras ou contadores visuais) e frase conversacional por baixo
- Blocos de insight usam as cores já definidas por categoria (azul para mood, verde para social, dourado para media, etc.)
- Secção de highlights com fundo ligeiramente diferente, estrelas douradas e cartões de memória com data e texto
- Micro-interações: pressionar o avatar faz um bounce suave; cartões de insight têm animação de escala ao pressionar
- Visual limpo, mobile-native, sem aspeto genérico — inspirado em apps como Daylio e Bearable

## Ecrãs / Secções

- **Aba Perfil (scroll principal)** — Header → Toggle → Stats → Insights (Hábitos, Multimédia, Social, Novidades) → Highlights
- **Modal de seleção de emoji** — Grelha de emojis para escolher o avatar, aparece a partir de baixo
- **Feed de memórias** — Abre como modal com lista vertical dos highlights e dias fechados no período selecionado, cada um com data, emoji e texto descritivo
