import { DailyNotebook } from "@/types/notebook";
import { formatDateKey } from "@/utils/date";

export function getDateRangeForPeriod(period: "week" | "month"): string[] {
  const now = new Date();
  const dates: string[] = [];
  const count = period === "week" ? 7 : 30;
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    dates.push(formatDateKey(d));
  }
  return dates;
}

export function getNotebooksForPeriod(
  notebooks: Record<string, DailyNotebook>,
  period: "week" | "month"
): DailyNotebook[] {
  const dates = getDateRangeForPeriod(period);
  return dates
    .map((d) => notebooks[d])
    .filter((nb): nb is DailyNotebook => !!nb);
}

export function computeStreak(notebooks: Record<string, DailyNotebook>): number {
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = formatDateKey(d);
    if (notebooks[key]) {
      const nb = notebooks[key];
      const hasContent =
        nb.mood.emotions.length > 0 ||
        nb.habits.some((h) => h.completed) ||
        nb.multimedia.length > 0 ||
        nb.novidades.length > 0 ||
        nb.social.length > 0 ||
        (nb.timeline && nb.timeline.length > 0);
      if (hasContent) {
        streak++;
      } else {
        if (i === 0) continue;
        break;
      }
    } else {
      if (i === 0) continue;
      break;
    }
  }
  return streak;
}

export function computeTotalEntries(nbs: DailyNotebook[]): number {
  return nbs.reduce((acc, nb) => {
    return (
      acc +
      nb.mood.emotions.length +
      nb.habits.filter((h) => h.completed).length +
      nb.multimedia.length +
      nb.novidades.length +
      nb.social.length +
      (nb.timeline?.length ?? 0)
    );
  }, 0);
}

export interface HabitInsight {
  id: string;
  name: string;
  icon: string;
  completionRate: number;
  completed: number;
  total: number;
}

export function computeHabitInsights(nbs: DailyNotebook[]): {
  habits: HabitInsight[];
  overallRate: number;
} {
  if (nbs.length === 0) return { habits: [], overallRate: 0 };

  const habitMap = new Map<string, { name: string; icon: string; completed: number; total: number }>();

  nbs.forEach((nb) => {
    nb.habits.forEach((h) => {
      const existing = habitMap.get(h.id);
      if (existing) {
        existing.total++;
        if (h.completed) existing.completed++;
      } else {
        habitMap.set(h.id, {
          name: h.name,
          icon: h.icon,
          completed: h.completed ? 1 : 0,
          total: 1,
        });
      }
    });
  });

  const habits: HabitInsight[] = Array.from(habitMap.entries())
    .map(([id, data]) => ({
      id,
      ...data,
      completionRate: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
    }))
    .sort((a, b) => b.completionRate - a.completionRate);

  const totalCompleted = habits.reduce((a, h) => a + h.completed, 0);
  const totalPossible = habits.reduce((a, h) => a + h.total, 0);
  const overallRate = totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0;

  return { habits: habits.slice(0, 6), overallRate };
}

export interface MediaInsight {
  movies: number;
  series: number;
  podcasts: number;
  books: number;
  total: number;
  bestItem?: { title: string; rating: number; type: string };
}

export function computeMediaInsights(nbs: DailyNotebook[]): MediaInsight {
  let movies = 0;
  let series = 0;
  let podcasts = 0;
  let books = 0;
  let bestItem: { title: string; rating: number; type: string } | undefined;

  nbs.forEach((nb) => {
    nb.multimedia.forEach((m) => {
      switch (m.type) {
        case "movie": movies++; break;
        case "series": series++; break;
        case "podcast": podcasts++; break;
        case "book": books++; break;
      }
      if (!bestItem || m.rating > bestItem.rating) {
        bestItem = { title: m.title, rating: m.rating, type: m.type };
      }
    });
  });

  return { movies, series, podcasts, books, total: movies + series + podcasts + books, bestItem };
}

export interface SocialInsight {
  people: { name: string; count: number }[];
  totalInteractions: number;
}

export function computeSocialInsights(nbs: DailyNotebook[]): SocialInsight {
  const peopleMap = new Map<string, number>();

  nbs.forEach((nb) => {
    nb.social.forEach((s) => {
      if (s.title) {
        s.title.split(/[,;&]/).forEach((name) => {
          const trimmed = name.trim();
          if (trimmed) {
            peopleMap.set(trimmed, (peopleMap.get(trimmed) || 0) + 1);
          }
        });
      }
    });
    nb.timeline?.forEach((t) => {
      if (t.category === "social" && t.title) {
        t.title.split(/[,;&]/).forEach((name) => {
          const trimmed = name.trim();
          if (trimmed) {
            peopleMap.set(trimmed, (peopleMap.get(trimmed) || 0) + 1);
          }
        });
      }
    });
  });

  const people = Array.from(peopleMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const totalInteractions = Array.from(peopleMap.values()).reduce((a, b) => a + b, 0);

  return { people, totalInteractions };
}

export interface NovidadesInsight {
  total: number;
  byCategory: { category: string; count: number; icon: string }[];
}

export function computeNovidadesInsights(nbs: DailyNotebook[]): NovidadesInsight {
  const catMap = new Map<string, { count: number; icon: string }>();
  let total = 0;

  const CATEGORY_ICONS: Record<string, string> = {
    comida: "🍽️", lugar: "📍", atividade: "🎯", pessoa: "👤",
    musica: "🎵", experiencia: "🌟", descoberta: "🔍", hobby: "🎨", outro: "💫",
    mood: "🌙", social: "👥", local: "📍", media: "🎬",
    habits: "⚡", activities: "🎯", food: "🍽️", sleep: "😴", thought: "💭",
  };

  nbs.forEach((nb) => {
    nb.novidades.forEach((n) => {
      total++;
      const cat = n.category || "outro";
      const existing = catMap.get(cat);
      if (existing) {
        existing.count++;
      } else {
        catMap.set(cat, { count: 1, icon: CATEGORY_ICONS[cat] || "💫" });
      }
    });

    nb.timeline?.forEach((entry) => {
      if (entry.isFirstTime) {
        total++;
        const cat = entry.category || "outro";
        const existing = catMap.get(cat);
        if (existing) {
          existing.count++;
        } else {
          catMap.set(cat, { count: 1, icon: CATEGORY_ICONS[cat] || "✨" });
        }
      }
    });
  });

  const byCategory = Array.from(catMap.entries())
    .map(([category, data]) => ({ category, ...data }))
    .sort((a, b) => b.count - a.count);

  return { total, byCategory };
}

export interface HighlightMemory {
  date: string;
  type: "highlight" | "closedDay";
  emoji: string;
  title: string;
  subtitle?: string;
  rating?: number;
}

export function computeHighlights(
  notebooks: Record<string, DailyNotebook>,
  period: "week" | "month"
): { highlightCount: number; closedDayCount: number; memories: HighlightMemory[] } {
  const dates = getDateRangeForPeriod(period);
  let highlightCount = 0;
  let closedDayCount = 0;
  const memories: HighlightMemory[] = [];

  dates.forEach((date) => {
    const nb = notebooks[date];
    if (!nb) return;

    if (nb.isClosed) {
      closedDayCount++;
      memories.push({
        date,
        type: "closedDay",
        emoji: "📕",
        title: nb.closedComment || "Dia fechado",
        rating: nb.dayRating,
      });
    }

    nb.timeline?.forEach((entry) => {
      if (entry.isHighlight) {
        highlightCount++;
        memories.push({
          date,
          type: "highlight",
          emoji: entry.emoji || "⭐",
          title: entry.title,
          subtitle: entry.subtitle,
        });
      }
    });
  });

  memories.sort((a, b) => b.date.localeCompare(a.date));

  return { highlightCount, closedDayCount, memories };
}
