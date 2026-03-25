import type { HabitDefinition, HabitDetailType, MarcoFilter, SocialGroup, UserObjective } from "@/types/notebook";

export const EMOTIONS = [
  { label: "Feliz", emoji: "😊" },
  { label: "Calmo", emoji: "😌" },
  { label: "Energético", emoji: "⚡" },
  { label: "Grato", emoji: "🙏" },
  { label: "Motivado", emoji: "🔥" },
  { label: "Apaixonado", emoji: "❤️" },
  { label: "Criativo", emoji: "🎨" },
  { label: "Pensativo", emoji: "🤔" },
  { label: "Nostálgico", emoji: "🌅" },
  { label: "Ansioso", emoji: "😰" },
  { label: "Cansado", emoji: "😴" },
  { label: "Triste", emoji: "😢" },
  { label: "Frustrado", emoji: "😤" },
  { label: "Stressado", emoji: "😩" },
  { label: "Solitário", emoji: "🥺" },
  { label: "Entediado", emoji: "😐" },
  { label: "Surpreso", emoji: "😲" },
  { label: "Orgulhoso", emoji: "🦁" },
  { label: "Inspirado", emoji: "✨" },
  { label: "Relaxado", emoji: "🧘" },
];

export const INTENSITY_LEVELS = [
  { key: "leve" as const, label: "Leve", color: "#C4B8A8" },
  { key: "moderado" as const, label: "Moderado", color: "#B8926A" },
  { key: "forte" as const, label: "Forte", color: "#8B7355" },
];

/** Sugestão para hábitos de exercício (multi-select) */
export const DEFAULT_MUSCLE_GROUPS_SUGGESTION = [
  "Bicep",
  "Peito",
  "Tricep",
  "Ombros",
  "Costas",
  "Pernas",
  "Antebraço",
  "Abdómen",
  "Glúteos",
  "Panturrilha",
];

/** Sugestão inicial para lista de leitura (active-list); o utilizador edita */
export const DEFAULT_READING_LIST_SUGGESTION = ["Livro atual"];

export const HABIT_DETAIL_TEMPLATE_OPTIONS: Array<{
  type: Exclude<HabitDetailType, "none">;
  label: string;
  description: string;
  emoji: string;
}> = [
  { type: "multi-select", label: "Várias escolhas", description: "Pills com várias opções (ex.: grupos musculares)", emoji: "🏷️" },
  { type: "active-list", label: "Item ativo", description: "Um foco de uma lista (ex.: livro a ler)", emoji: "📚" },
  { type: "duration", label: "Duração", description: "Tempo com unidade (min, h…)", emoji: "⏱️" },
  { type: "quantity", label: "Quantidade", description: "Valor com unidade (L, km…)", emoji: "📊" },
  { type: "rating", label: "Classificação", description: "Estrelas até um máximo", emoji: "⭐" },
  { type: "text", label: "Texto livre", description: "Nota curta opcional", emoji: "✍️" },
];

export const DEFAULT_HABITS: HabitDefinition[] = [
  { id: "water", name: "Beber Água", icon: "💧" },
  {
    id: "exercise",
    name: "Exercício",
    icon: "🏋️",
    detailConfig: { type: "multi-select", options: [...DEFAULT_MUSCLE_GROUPS_SUGGESTION] },
  },
  { id: "read", name: "Ler", icon: "📖" },
  { id: "meditate", name: "Meditar", icon: "🧘" },
  { id: "sleep8h", name: "Dormir 8h", icon: "😴" },
  { id: "healthy", name: "Comer Saudável", icon: "🥗" },
  { id: "noscreen", name: "Sem Ecrãs", icon: "📵" },
  { id: "journal", name: "Journaling", icon: "✍️" },
  { id: "walk", name: "Caminhar", icon: "🚶" },
  { id: "stretch", name: "Alongar", icon: "🤸" },
  { id: "cook", name: "Cozinhar", icon: "👨‍🍳" },
  { id: "learn", name: "Aprender", icon: "🧠" },
];

export const HABIT_EMOJIS = [
  "💧", "🏋️", "📖", "🧘", "😴", "🥗", "📵", "✍️", "🚶", "🤸",
  "👨‍🍳", "🧠", "🎯", "💪", "🏃", "🚴", "🧹", "🎵", "📸", "🌿",
  "💊", "☀️", "🧊", "🫖", "🍎", "🛏️", "📝", "🎧", "🧪", "🙏",
];

export const MULTIMEDIA_TYPES = [
  { key: "movie" as const, label: "Filme", icon: "🎬" },
  { key: "series" as const, label: "Série", icon: "📺" },
  { key: "podcast" as const, label: "Podcast", icon: "🎙️" },
  { key: "book" as const, label: "Livro", icon: "📚" },
];

export const MULTIMEDIA_PARAMS = [
  { key: "acting", label: "Atuações" },
  { key: "artDirection", label: "Direção de Arte" },
  { key: "plotTwist", label: "Plot Twist" },
  { key: "narrative", label: "Narrativa" },
  { key: "soundtrack", label: "Sonoplastia" },
];

export const NOVIDADE_CATEGORIES = [
  { key: "comida", label: "Comida", icon: "🍽️", color: "#D4956A" },
  { key: "lugar", label: "Lugar", icon: "📍", color: "#7BA89E" },
  { key: "atividade", label: "Atividade", icon: "🎯", color: "#C48B8B" },
  { key: "pessoa", label: "Pessoa", icon: "👤", color: "#9B8EC4" },
  { key: "musica", label: "Música", icon: "🎵", color: "#C9A96E" },
  { key: "experiencia", label: "Experiência", icon: "🌟", color: "#D4A04A" },
  { key: "descoberta", label: "Descoberta", icon: "🔍", color: "#6C9BCF" },
  { key: "hobby", label: "Hobby", icon: "🎨", color: "#8BB5C9" },
  { key: "outro", label: "Outro", icon: "💫", color: "#A69279" },
];

export const NOTEBOOK_PAGES = [
  { key: "mood", label: "Mood", icon: "🌙", description: "Como te sentiste" },
  { key: "habits", label: "Hábitos", icon: "⚡", description: "O que completaste" },
  { key: "multimedia", label: "Média", icon: "🎬", description: "O que viste/ouviste" },
  { key: "novidades", label: "Novidades", icon: "✨", description: "Algo novo" },
  { key: "social", label: "Social", icon: "👥", description: "Com quem estiveste" },
  { key: "sports", label: "Desporto", icon: "⚽", description: "O que acompanhaste" },
  { key: "news", label: "Notícias", icon: "📰", description: "O que te marcou" },
  { key: "pc", label: "PC", icon: "💻", description: "Como usaste o PC" },
];

export const QUICK_CATEGORIES = [
  { key: "mood" as const, label: "Mood", emoji: "🌙", color: "#7B8EC4", colorLight: "#E8EBF5" },
  { key: "social" as const, label: "Social", emoji: "👥", color: "#6A9E7E", colorLight: "#E4F0E8" },
  { key: "local" as const, label: "Local", emoji: "📍", color: "#C4786A", colorLight: "#F5E4E1" },
  { key: "media" as const, label: "Mídia", emoji: "🎬", color: "#C9A04E", colorLight: "#F5EFD8" },
  { key: "habits" as const, label: "Hábito", emoji: "⚡", color: "#5A9E8F", colorLight: "#DFF0EC" },
  { key: "activities" as const, label: "Atividades", emoji: "🎯", color: "#8B6EC4", colorLight: "#EDE4F5" },
];

export const EXTRA_CATEGORIES = [
  { key: "food" as const, label: "Alimentação", emoji: "🍽️", color: "#C4916A", colorLight: "#F5EBE1" },
  { key: "sleep" as const, label: "Sono", emoji: "😴", color: "#8B7EC4", colorLight: "#EDEAF5" },
  { key: "thought" as const, label: "Pensamento", emoji: "💭", color: "#7E9E6A", colorLight: "#E8F0E1" },
  { key: "sports" as const, label: "Desporto", emoji: "⚽", color: "#4A8B6A", colorLight: "#E4F0E8" },
  { key: "news" as const, label: "Notícias", emoji: "📰", color: "#5A6E8C", colorLight: "#E8EDF5" },
  { key: "pc" as const, label: "PC", emoji: "💻", color: "#7E6EC4", colorLight: "#EDE4F5" },
];

export const CATEGORY_COLOR_MAP: Record<string, { color: string; colorLight: string; emoji: string }> = {
  mood: { color: "#7B8EC4", colorLight: "#E8EBF5", emoji: "🌙" },
  social: { color: "#6A9E7E", colorLight: "#E4F0E8", emoji: "👥" },
  local: { color: "#C4786A", colorLight: "#F5E4E1", emoji: "📍" },
  media: { color: "#C9A04E", colorLight: "#F5EFD8", emoji: "🎬" },
  habits: { color: "#5A9E8F", colorLight: "#DFF0EC", emoji: "⚡" },
  activities: { color: "#8B6EC4", colorLight: "#EDE4F5", emoji: "🎯" },
  food: { color: "#C4916A", colorLight: "#F5EBE1", emoji: "🍽️" },
  sleep: { color: "#8B7EC4", colorLight: "#EDEAF5", emoji: "😴" },
  thought: { color: "#7E9E6A", colorLight: "#E8F0E1", emoji: "💭" },
  sports: { color: "#4A8B6A", colorLight: "#E4F0E8", emoji: "⚽" },
  news: { color: "#5A6E8C", colorLight: "#E8EDF5", emoji: "📰" },
  pc: { color: "#7E6EC4", colorLight: "#EDE4F5", emoji: "💻" },
};

export const CONVERSATIONAL_LABELS: Record<string, {
  modalTitle: string;
  timelinePrefix: (title: string, mediaType?: string) => string;
}> = {
  mood: {
    modalTitle: "Como te sentiste?",
    timelinePrefix: (title: string) => `Senti-me ${title.toLowerCase()}...`,
  },
  social: {
    modalTitle: "Com quem estiveste?",
    timelinePrefix: (title: string) => `Estive com ${title}`,
  },
  local: {
    modalTitle: "Onde foste?",
    timelinePrefix: (title: string) => `Fui a ${title}`,
  },
  media: {
    modalTitle: "O que viste/ouviste/leste?",
    timelinePrefix: (title: string, mediaType?: string) => {
      switch (mediaType) {
        case "movie": return `Vi o filme ${title}`;
        case "series": return `Assisti a ${title}`;
        case "podcast": return `Ouvi o podcast ${title}`;
        case "book": return `Li ${title}`;
        default: return `Vi ${title}`;
      }
    },
  },
  habits: {
    modalTitle: "O que completaste?",
    timelinePrefix: (title: string) => `Completei ${title}`,
  },
  activities: {
    modalTitle: "O que fizeste?",
    timelinePrefix: (title: string) => `Fui ${title.toLowerCase()}`,
  },
  food: {
    modalTitle: "O que comeste?",
    timelinePrefix: (title: string) => title,
  },
  sleep: {
    modalTitle: "Como foi o teu sono?",
    timelinePrefix: (title: string) => title,
  },
  thought: {
    modalTitle: "O que pensaste?",
    timelinePrefix: (title: string) => `Pensei em ${title.toLowerCase()}...`,
  },
  sports: {
    modalTitle: "Que desporto viste?",
    timelinePrefix: (title: string) => title,
  },
  news: {
    modalTitle: "Que notícia marcou o teu dia?",
    timelinePrefix: (title: string) => title,
  },
  pc: {
    modalTitle: "Como usaste o PC?",
    timelinePrefix: (title: string) => title,
  },
};

export const DAY_BLOCK_CONFIG = {
  morning: {
    key: "morning" as const,
    label: "Manhã",
    emoji: "☀️",
    hours: [5, 13],
    bg: "#FFF8E7",
    bgDark: "#F5EDD4",
    accent: "#D4A04A",
    emptyCta: "Como dormiste esta noite?",
  },
  afternoon: {
    key: "afternoon" as const,
    label: "Tarde",
    emoji: "🌤️",
    hours: [13, 21],
    bg: "#EDF5EE",
    bgDark: "#D8EBDA",
    accent: "#6A9E7E",
    emptyCta: "O que fizeste hoje?",
  },
  night: {
    key: "night" as const,
    label: "Noite",
    emoji: "🌙",
    hours: [21, 5],
    bg: "#E8EDF5",
    bgDark: "#D4DCF0",
    accent: "#6A7EC4",
    emptyCta: "Como foi o teu dia?",
  },
};

export const MEAL_TYPES = [
  { key: "breakfast" as const, label: "Pequeno-almoço", emoji: "🥐" },
  { key: "lunch" as const, label: "Almoço", emoji: "🍝" },
  { key: "dinner" as const, label: "Jantar", emoji: "🍽️" },
];

export const FOOD_TYPES = [
  { key: "caseiro" as const, label: "Caseiro", emoji: "🏠" },
  { key: "restaurante" as const, label: "Restaurante", emoji: "🍴" },
  { key: "fastfood" as const, label: "Fast Food", emoji: "🍔" },
  { key: "restos" as const, label: "Restos", emoji: "📦" },
];

export const LIQUID_TYPES = [
  { key: "agua" as const, label: "Água", emoji: "💧" },
  { key: "sumo" as const, label: "Sumo", emoji: "🧃" },
  { key: "alcool" as const, label: "Álcool", emoji: "🍷" },
];

export const SPORTS_TYPES = [
  { key: "futebol", label: "Futebol", emoji: "⚽" },
  { key: "f1", label: "F1", emoji: "🏎️" },
  { key: "nba", label: "NBA", emoji: "🏀" },
  { key: "ufc", label: "UFC", emoji: "🥊" },
  { key: "tenis", label: "Ténis", emoji: "🎾" },
  { key: "outro", label: "Outro", emoji: "🏆" },
];

export const NEWS_CATEGORIES = [
  "IA",
  "Política",
  "Cripto",
  "Economia",
  "Tecnologia",
  "Desporto",
  "Geopolítica",
  "Ciência",
];

export const NEWS_IMPACT = ["Baixo", "Interessante", "Importante", "Histórico"];

export const NEWS_RELEVANCE = ["Irrelevante", "Curioso", "Relevante", "Muito relevante"];

export const PC_TYPES = [
  { key: "gaming", label: "Gaming", emoji: "🎮" },
  { key: "trabalho", label: "Trabalho", emoji: "💻" },
  { key: "estudo", label: "Estudo", emoji: "📚" },
  { key: "conteudo", label: "Conteúdo", emoji: "🎬" },
  { key: "navegacao", label: "Navegação", emoji: "🌐" },
  { key: "aprender", label: "Aprender", emoji: "🧠" },
];

export const CUISINE_TYPES = [
  "Portuguesa",
  "Italiana",
  "Mexicana",
  "Japonesa",
  "Indiana",
  "Fast Food",
  "Chinesa",
  "Grega",
  "Americana",
  "Outra",
];

export const SOCIAL_GROUPS: SocialGroup[] = [
  "sozinho",
  "família",
  "amigos",
  "colegas",
  "parceiro",
];

export const DAY_TAGS_PREDEFINED = [
  { key: "cinema", label: "Dia de cinema", emoji: "🎬" },
  { key: "produtivo", label: "Dia produtivo", emoji: "💻" },
  { key: "social", label: "Dia social", emoji: "👥" },
  { key: "tranquilo", label: "Dia tranquilo", emoji: "😌" },
  { key: "dificil", label: "Dia difícil", emoji: "🌧️" },
  { key: "aprendizagem", label: "Dia de aprendizagem", emoji: "🧠" },
  { key: "gastronomico", label: "Dia gastronómico", emoji: "🍜" },
  { key: "desportivo", label: "Dia desportivo", emoji: "⚽" },
  { key: "especial", label: "Dia especial", emoji: "✨" },
  { key: "nao_fazer_nada", label: "Dia de não fazer nada", emoji: "🛋️" },
];

export const OBJECTIVES_PREDEFINED: Array<Omit<UserObjective, "isActive" | "targetValue">> = [
  { id: "wake_early", label: "Acordar antes das 10h", emoji: "☀️", cardCategory: "sleep" },
  { id: "only_water", label: "Só beber água", emoji: "💧", cardCategory: "food" },
  { id: "no_fastfood", label: "Sem fast food", emoji: "🥗", cardCategory: "food" },
  { id: "no_alcohol", label: "Sem álcool", emoji: "🚫🍷", cardCategory: "food" },
];

export const FRAGMENT_SENTIMENTS = [
  { key: 'positivo' as const, label: 'Positivo', emoji: '😊', color: '#7A9E7E', colorLight: '#E8F0E9' },
  { key: 'nostalgico' as const, label: 'Nostalgico', emoji: '🌆', color: '#C9A96E', colorLight: '#F5EFD8' },
  { key: 'agridoce' as const, label: 'Agridoce', emoji: '🌤️', color: '#B8926A', colorLight: '#F5EDE0' },
  { key: 'dificil' as const, label: 'Dificil', emoji: '🌧️', color: '#C47B7B', colorLight: '#F5E0E0' },
  { key: 'transformador' as const, label: 'Transformador', emoji: '🔮', color: '#8B6EC4', colorLight: '#EDE4F5' },
];

export const FRAGMENT_DURATIONS = [
  { key: 'flash' as const, label: 'Flash', emoji: '⚡', description: 'Segundos a minutos' },
  { key: 'momento' as const, label: 'Momento', emoji: '🕐', description: 'Horas' },
  { key: 'capitulo' as const, label: 'Capitulo', emoji: '📖', description: 'Dias' },
];

export const FRAGMENT_EMOJI_OPTIONS = [
  '😊', '😢', '🥹', '😤', '🤯', '😍', '🥺', '😌',
  '🔥', '💔', '✨', '🌆', '🎉', '💪', '🙏', '❤️',
  '🌧️', '☀️', '🌙', '⭐', '🎭', '🏆', '🎵', '🍃',
  '🤝', '👨‍👩‍👧‍👦', '🏠', '✈️', '🎓', '💡', '🎯', '🌊',
];

export const THOUGHT_TYPES = [
  { key: "frase" as const, label: "Frase", emoji: "💬" },
  { key: "conversa" as const, label: "Conversa", emoji: "🗣️" },
  { key: "dialogo_filme" as const, label: "Diálogo de filme", emoji: "🎬" },
  { key: "ideia" as const, label: "Ideia", emoji: "💡" },
];

export const BLOCK_SUGGESTIONS = {
  morning: [
    { emoji: "😴", text: "Como dormiste?", category: "sleep" as const, matchCategory: "sleep" },
    { emoji: "🥐", text: "Pequeno-almoço?", category: "food" as const, matchCategory: "food" },
    { emoji: "🌤️", text: "Como te sentes?", category: "mood" as const, matchCategory: "mood" },
  ],
  afternoon: [
    { emoji: "🍽️", text: "O que almoçaste?", category: "food" as const, matchCategory: "food" },
    { emoji: "🎯", text: "O que fizeste?", category: "activities" as const, matchCategory: "activities" },
    { emoji: "👥", text: "Com quem estiveste?", category: "social" as const, matchCategory: "social" },
  ],
  night: [
    { emoji: "🍽️", text: "O que jantaste?", category: "food" as const, matchCategory: "food" },
    { emoji: "🎬", text: "O que viste/ouviste?", category: "media" as const, matchCategory: "media" },
    { emoji: "🌙", text: "Como foi o teu dia?", category: "mood" as const, matchCategory: "mood" },
  ],
};

export const MONTHLY_STAT_CARDS = [
  { key: "habitCompletionRate", label: "Habitos", emoji: "⚡", suffix: "%" },
  { key: "objectiveCompletionRate", label: "Objetivos", emoji: "🎯", suffix: "%" },
  { key: "totalFragments", label: "Fragmentos", emoji: "📖" },
  { key: "totalMarcos", label: "Marcos", emoji: "🏆" },
  { key: "uniqueLocationsCount", label: "Locais", emoji: "📍" },
  { key: "daysWithEntries", label: "Dias", emoji: "🗓️" },
] as const;

export const MARCO_FILTER_OPTIONS: Array<{ key: MarcoFilter; label: string; emoji: string }> = [
  { key: "all", label: "Todos", emoji: "🏆" },
  { key: "fragment", label: "Fragmentos", emoji: "📖" },
  { key: "media", label: "Multimedia", emoji: "🎬" },
  { key: "sports", label: "Desporto", emoji: "⚽" },
  { key: "news", label: "Noticias", emoji: "📰" },
  { key: "social", label: "Social", emoji: "👥" },
  { key: "activities", label: "Atividades", emoji: "🎯" },
  { key: "local", label: "Locais", emoji: "📍" },
];
