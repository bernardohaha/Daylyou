# Novas categorias + botão "Mais categorias" + toggle "Primeira vez"

## Resumo

Adicionar na aba /registo 4 novas categorias secundárias (Alimentação, Sono, Pensamento, Novidades como tag), um botão para expandir categorias extra, e um toggle universal de "Primeira vez?" em todos os modais.

---

## Features

### 1. Toggle "Primeira vez?" (substitui a categoria Novidades)

- Em **todos os modais** de registo rápido (Mood, Social, Local, Media, Hábitos, Atividades, Alimentação, Sono, Pensamento), aparece um **toggle discreto** no fundo do formulário: **"Primeira vez? ✨"**
- Quando ativado, a entrada fica marcada com um badge especial na timeline (ex: badge "Novo!" ou ícone ✨)
- Isto substitui a categoria "Novidades" — em vez de ser uma categoria separada, é uma propriedade de qualquer entrada

### 2. Categoria: Alimentação 🍽️

- Modal com **3 blocos colapsáveis**: Pequeno-almoço, Almoço, Jantar
- Ao clicar num bloco, faz **dropdown** com:
  - **Tipo**: Caseiro, Restaurante, Fast Food, Restos (chips de seleção única)
  - **Líquidos**: Água, Sumo, Álcool (chips de seleção múltipla)
  - **Sobremesa**: Toggle simples (sim/não)
  - **Hora** (opcional)
  - **Local** e **Com quem** — com chips de contexto do dia (pessoas/locais já registados)
- Modo "Aprofundar": campo de **notas** para descrever a refeição
- Na timeline, texto conversacional: "Almocei fora" / "Pequeno-almoço caseiro"

### 3. Categoria: Sono 😴

- Modal com:
  - **Hora de deitar** e **Hora de acordar** (campos de hora)
  - **Horas dormidas** (calculado automaticamente ou editável)
  - **Qualidade do sono** (1-5 estrelas)
- Modo "Aprofundar": notas adicionais
- Na timeline, texto conversacional: "Dormi 7 horas" / "Acordei às 8h"
- A **sugestão "Como dormiste?"** no bloco Manhã agora abre o modal de Sono em vez do modal de Mood

### 4. Categoria: Pensamento 💭

- Modal com **4 tipos de pensamento** (chips de seleção):
  - 💬 Frase
  - 🗣️ Conversa com alguém
  - 🎬 Diálogo de filme
  - 💡 Ideia
- Campo de **texto livre** para escrever o pensamento
- **Hora e bloco do dia** opcionais (como nas outras categorias)
- Na timeline, texto conversacional: "Pensei em..." / "Tive uma ideia..."

### 5. Botão "Mais categorias"

- Aparece entre a grelha de **Registo Rápido** (6 categorias principais) e o botão **"Registar o dia"**
- Texto: **"+ Mais categorias"**
- Ao clicar, a grelha **expande com animação suave** mostrando as categorias extra:
  - 🍽️ Alimentação
  - 😴 Sono
  - 💭 Pensamento
- As categorias extra aparecem numa nova fileira na mesma grelha, com o mesmo estilo visual

---

## Design

- Os novos modais seguem o **mesmo padrão visual** dos existentes (header colorido, toggle Manhã/Tarde/Noite, botão Aprofundar)
- Cada nova categoria tem a sua **cor distinta**:
  - Alimentação: tom laranja-terra
  - Sono: tom azul-lavanda
  - Pensamento: tom verde-salva
- O botão "Mais categorias" é discreto, com ícone de seta para baixo que roda ao expandir
- Os blocos de refeição (Pequeno-almoço, Almoço, Jantar) são **acordeões** com ícone de dropdown
- O toggle "Primeira vez?" é um switch pequeno e elegante com emoji ✨

---

## Alterações de dados

- Nova propriedade `isFirstTime?: boolean` em `TimelineEntry`
- Novas categorias no tipo `TimelineCategory`: `'food' | 'sleep' | 'thought'`
- Novos tipos para dados específicos: `FoodEntry`, `SleepEntry`, `ThoughtEntry`
- Constantes atualizadas com cores, labels conversacionais e sugestões para as novas categorias
- Sugestão "Como dormiste?" no bloco Manhã passa a abrir categoria `sleep` em vez de `mood`

