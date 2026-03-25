export type IntensityLevel = 'leve' | 'moderado' | 'forte';

export interface MoodEntry {
  emotions: string[];
  intensities?: Record<string, IntensityLevel>;
  note?: string;
  voiceNoteUri?: string;
}

export type HabitDetailType =
  | "multi-select"
  | "active-list"
  | "duration"
  | "quantity"
  | "rating"
  | "text"
  | "none";

export interface HabitDetailConfig {
  type: HabitDetailType;
  /** multi-select, active-list */
  options?: string[];
  /** active-list: itens concluídos / arquivo */
  archived?: string[];
  /** duration, quantity */
  unit?: string;
  /** rating (default 5) */
  max?: number;
}

export interface HabitEntry {
  id: string;
  name: string;
  icon: string;
  completed: boolean;
  detailValue?: string | string[] | number | null;
}

/** Definição de hábito padrão (app) com template opcional */
export interface HabitDefinition {
  id: string;
  name: string;
  icon: string;
  detailConfig?: HabitDetailConfig;
}

export interface CustomHabit {
  id: string;
  name: string;
  icon: string;
  detailConfig?: HabitDetailConfig;
}

export type ObjectiveCardCategory = 'sleep' | 'food' | 'custom';

export interface UserObjective {
  id: string;
  label: string;
  emoji: string;
  cardCategory: ObjectiveCardCategory;
  isActive: boolean;
  targetValue?: string;
}

export interface DailyObjectiveStatus {
  objectiveId: string;
  met: boolean;
}

export type FragmentSentiment = 'positivo' | 'nostalgico' | 'agridoce' | 'dificil' | 'transformador';
export type FragmentDuration = 'flash' | 'momento' | 'capitulo';

export interface LinkedRegisto {
  type: string;
  label: string;
  emoji?: string;
  entryId?: string;
  /** Contexto extra (ex.: detalhe do hábito) */
  detailNote?: string;
}

export interface FragmentEntry {
  id: string;
  date: string;
  dateEnd?: string;
  createdAt: string;
  coverPhoto?: string;
  title: string;
  emoji: string;
  sentiment: FragmentSentiment;
  duration: FragmentDuration;
  story: string;
  photos: string[];
  people: string[];
  location?: string;
  locationName?: string;
  timeContext?: string;
  tags: string[];
  linkedRegistos: LinkedRegisto[];
  isFirstTime?: boolean;
  isMarco?: boolean;
}

export interface MultimediaEntry {
  id: string;
  type: 'movie' | 'series' | 'podcast' | 'book';
  title: string;
  posterUrl?: string;
  withWho?: string;
  where?: string;
  rating: number;
  ratings?: {
    acting?: number;
    artDirection?: number;
    plotTwist?: number;
    narrative?: number;
    soundtrack?: number;
  };
  note?: string;
}

export interface NovidadeEntry {
  id: string;
  title: string;
  description: string;
  category?: string;
}

export interface SocialEntry {
  id: string;
  title: string;
  description: string;
  location?: string;
  coordinates?: { latitude: number; longitude: number };
  memorableMoment?: string;
  photos: string[];
}

export type TimelineCategory =
  | 'mood'
  | 'social'
  | 'local'
  | 'media'
  | 'habits'
  | 'activities'
  | 'food'
  | 'sleep'
  | 'thought'
  | 'sports'
  | 'news'
  | 'pc';

export type DayPart = 'morning' | 'afternoon' | 'night';

export type MealType = 'breakfast' | 'lunch' | 'dinner';
export type FoodType = 'caseiro' | 'restaurante' | 'fastfood' | 'restos';
export type LiquidType = 'agua' | 'sumo' | 'alcool';
export type ThoughtType = 'frase' | 'conversa' | 'dialogo_filme' | 'ideia';
export type SocialGroup = 'sozinho' | 'família' | 'amigos' | 'colegas' | 'parceiro';

export interface MealEntry {
  meal: MealType;
  foodType?: FoodType;
  cuisineType?: string;
  dishName?: string;
  mealTime?: string;
  socialGroup?: SocialGroup;
  liquids: LiquidType[];
  hasDessert: boolean;
  location?: string;
  withWho?: string;
  note?: string;
}

export interface SleepData {
  bedTimePill?: string;
  wakeTimePill?: string;
  bedTime?: string;
  wakeTime?: string;
  hoursSlept?: number;
  quality: number;
  note?: string;
}

export interface ThoughtData {
  type: ThoughtType;
  text: string;
}

export interface SportsData {
  sportType: string;
  competition?: string;
  teams?: string;
  result?: string;
  supportedTeam?: string;
  emotion?: string;
}

export interface NewsData {
  title: string;
  source?: string;
  category: string;
  impact: string;
  personalRelevance: string;
}

export interface PcData {
  type: string;
  subCategory?: string;
  duration?: number;
}

export interface TimelineEntry {
  id: string;
  category: TimelineCategory;
  time: string;
  endTime?: string;
  dayPart?: DayPart;
  title: string;
  subtitle?: string;
  emoji?: string;
  isKeyMoment?: boolean;
  isHighlight?: boolean;
  isMarco?: boolean;
  isFirstTime?: boolean;
  mealData?: MealEntry;
  sleepData?: SleepData;
  thoughtData?: ThoughtData;
  sportsData?: SportsData;
  newsData?: NewsData;
  pcData?: PcData;
}

export interface DailyNotebook {
  date: string;
  dayRating: number;
  summary: string;
  tags: string[];
  photos: string[];
  mood: MoodEntry;
  habits: HabitEntry[];
  multimedia: MultimediaEntry[];
  novidades: NovidadeEntry[];
  social: SocialEntry[];
  timeline: TimelineEntry[];
  isClosed?: boolean;
  closedComment?: string;
  keyMoments?: string[];
  dayTags?: string[];
  objectives?: DailyObjectiveStatus[];
  fragments?: FragmentEntry[];
}

export interface MonthlyNotebook {
  month: string;
  coverPhotos: string[];
  coverPhrase?: string;
  closingNote?: string;
  isClosed: boolean;
  closedAt?: string;
}

export type MarcoFilter = "all" | "fragment" | TimelineCategory;

export interface MarcoItem {
  id: string;
  source: "timeline" | "fragment";
  date: string;
  month: string;
  title: string;
  subtitle?: string;
  emoji: string;
  category: MarcoFilter;
  categoryLabel: string;
  coverPhoto?: string;
  time?: string;
}

export interface MonthlyNotebookStats {
  month: string;
  daysWithEntries: number;
  totalEntries: number;
  totalFragments: number;
  totalMarcos: number;
  habitCompletionRate: number;
  objectiveCompletionRate: number | null;
  mediaCounts: Record<MultimediaEntry["type"], number>;
  sportsCount: number;
  newsCount: number;
  topPeople: Array<{ name: string; count: number }>;
  uniqueLocationsCount: number;
  dominantEmoji: string;
  generatedPhrase: string;
  generatedCoverPhotos: string[];
  marcos: MarcoItem[];
}
