# Timeline em 3 Blocos + Linguagem Conversacional + Edição + Highlights + Sugestões

## Resumo
Implementação das 7 features descritas na aba **Registo**: timeline dividida em blocos Manhã/Tarde/Noite, linguagem conversacional, hora de fim, edição de entradas, highlights ⭐, sugestões rápidas por bloco, e chips de contexto do dia.

---

### Feature 1 — Timeline em 3 Blocos de 8h
- A timeline é dividida em **Manhã (05h–13h)**, **Tarde (13h–21h)** e **Noite (21h–05h)**
- Cada bloco tem cor própria: amarelo quente, verde suave, azul escuro
- Blocos vazios mostram mensagem contextual: "Como dormiste?", "O que fizeste hoje?", "Como foi o teu dia?"
- Entradas sem hora aparecem no topo do bloco correspondente
- Entradas com hora aparecem ordenadas cronologicamente dentro do bloco

### Feature 2 — Linguagem Conversacional
- Os cards da timeline usam frases em primeira pessoa em vez de labels genéricos
  - "Senti-me feliz..." em vez de "Mood: Feliz"
  - "Vi o filme Interstellar" em vez de "Vi: Interstellar"
  - "Estive com o João" em vez de "Com João"
- Os títulos dos modais também mudam: "Como te sentiste?", "Com quem estiveste?", "O que fizeste?", etc.

### Feature 3 — Hora de Fim + Toggle Manhã/Tarde/Noite
- No modal de registo, aparece um **toggle de 3 opções**: Manhã / Tarde / Noite (modo rápido sem horas)
- Campos opcionais de "A que horas começaste?" e "Até que horas?"
- Na timeline: entradas sem hora mostram apenas o bloco; com início mostram "14h"; com início e fim mostram "14h → 16h"

### Feature 4 — Editar Bloco ao Clicar
- Ao tocar num card da timeline, abre o modal pré-preenchido com os dados da entrada
- O modal detecta se é criação ou edição
- Em modo edição, aparece botão **"Eliminar"** vermelho no footer (com confirmação)
- Guardar atualiza a entrada existente em vez de criar uma nova

### Feature 5 — Highlight do Dia ⭐
- Cada card tem uma **estrela** no canto superior direito
- Ao tocar, a entrada fica marcada como destaque (borda da cor da categoria)
- **Máximo 3 highlights por dia** — ao tentar mais, aparece aviso
- Os highlights aparecem em destaque no resumo do dia

### Feature 6 — Sugestões Rápidas por Bloco
- Abaixo da mensagem de bloco vazio, aparecem **chips horizontais** com sugestões contextuais:
  - Manhã: "Como dormiste?", "Pequeno-almoço?", "Como te sentes?"
  - Tarde: "O que almoçaste?", "O que fizeste?", "Com quem estiveste?"
  - Noite: "O que jantaste?", "O que viste/ouviste?", "Como foi o teu dia?", "Fechar o dia"
- Chips desaparecem automaticamente quando a categoria correspondente já tem entrada nesse período

### Feature 7 — Chips de Contexto ("Com quem" / "Onde")
- Os modais que têm campos "Com quem" e "Onde" mostram **chips com dados já usados hoje**
- Ex: se registaste "Café com João", ao abrir outro modal aparece chip "João" para seleção rápida
- Chips são agregados de todas as entradas do dia (social, media, etc.)

---

### Alterações de dados
- **TimelineEntry** ganha campos: `dayPart`, `endTime`, `isHighlight`
- **NotebookProvider** ganha métodos: `updateTimelineEntry`, `deleteTimelineEntry`, `toggleHighlight`
- **constants/notebook.ts** ganha campos de linguagem conversacional por categoria
- Novo utilitário **utils/dayContext.ts** para agregar pessoas e locais do dia

### Design visual
- 3 cores de fundo para os blocos: amarelo claro (#FFF8E7), verde suave (#EDF5EE), azul escuro (#E8EDF5)
- Cards com highlight têm borda subtil da cor da categoria + estrela preenchida
- Sugestões como chips arredondados com emoji + texto curto, scroll horizontal
- Toggle Manhã/Tarde/Noite com visual segmentado no topo do modal
