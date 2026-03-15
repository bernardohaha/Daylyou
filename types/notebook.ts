export type IntensityLevel = 'leve' | 'moderado' | 'forte';

export interface MoodEntry {
  emotions: string[];
  intensities?: Record<string, IntensityLevel>;
  note?: string;
  voiceNoteUri?: string;
}

export interface HabitEntry {
  id: string;
  name: string;
  icon: string;
  completed: boolean;
}

export interface CustomHabit {
  id: string;
  name: string;
  icon: string;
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
}
