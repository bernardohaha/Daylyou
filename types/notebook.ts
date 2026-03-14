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

export type TimelineCategory = 'mood' | 'social' | 'local' | 'media' | 'habits' | 'activities';

export type DayPart = 'morning' | 'afternoon' | 'night';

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
}
