import { CATEGORY_COLOR_MAP } from "@/constants/notebook";
import type {
  DailyNotebook,
  FragmentEntry,
  MarcoItem,
  MonthlyNotebook,
  MonthlyNotebookStats,
  TimelineEntry,
} from "@/types/notebook";
import { getEntryCategoryEmoji, getEntryCategoryLabel, getEntrySubtitle } from "@/utils/entries";

const FALLBACK_EMOJI = "🏆";

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function buildEmptyMonthlyNotebook(month: string): MonthlyNotebook {
  return {
    month,
    coverPhotos: [],
    isClosed: false,
  };
}

function normalizeName(value: string): string {
  return value.trim();
}

function addCounter(map: Map<string, number>, rawValue?: string) {
  const value = normalizeName(rawValue ?? "");
  if (!value) return;
  map.set(value, (map.get(value) ?? 0) + 1);
}

function addSetValue(set: Set<string>, rawValue?: string) {
  const value = normalizeName(rawValue ?? "");
  if (!value) return;
  set.add(value);
}

function sortByCount(map: Map<string, number>, limit = 3): Array<{ name: string; count: number }> {
  return Array.from(map.entries())
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    })
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function collectMonthlyNotebooks(month: string, notebooks: Record<string, DailyNotebook>) {
  return Object.entries(notebooks)
    .filter(([date]) => date.startsWith(`${month}-`))
    .sort((a, b) => b[0].localeCompare(a[0]));
}

function getTimelineCoverPhoto(entry: TimelineEntry, notebook: DailyNotebook): string | undefined {
  if (entry.category === "media") {
    const media = notebook.multimedia.find((item) => item.title === entry.title);
    if (media?.posterUrl) return media.posterUrl;
  }
  return notebook.photos?.[0] ?? notebook.social?.[0]?.photos?.[0];
}

function buildMarcoItemFromEntry(date: string, entry: TimelineEntry, notebook: DailyNotebook): MarcoItem {
  return {
    id: entry.id,
    source: "timeline",
    date,
    month: date.slice(0, 7),
    title: entry.title,
    subtitle: getEntrySubtitle(entry),
    emoji: entry.emoji ?? getEntryCategoryEmoji(entry.category),
    category: entry.category,
    categoryLabel: getEntryCategoryLabel(entry.category),
    coverPhoto: getTimelineCoverPhoto(entry, notebook),
    time: entry.time,
  };
}

function buildMarcoItemFromFragment(date: string, fragment: FragmentEntry): MarcoItem {
  return {
    id: fragment.id,
    source: "fragment",
    date,
    month: date.slice(0, 7),
    title: fragment.title,
    subtitle: fragment.story,
    emoji: fragment.emoji || FALLBACK_EMOJI,
    category: "fragment",
    categoryLabel: "Fragmento",
    coverPhoto: fragment.coverPhoto ?? fragment.photos?.[0],
  };
}

export function normalizeMonthlyNotebook(
  notebook: Partial<MonthlyNotebook> | undefined,
  month: string
): MonthlyNotebook {
  const base = buildEmptyMonthlyNotebook(month);
  return {
    ...base,
    ...notebook,
    month,
    coverPhotos: notebook?.coverPhotos ?? base.coverPhotos,
  };
}

export function getAllMarcoItems(notebooks: Record<string, DailyNotebook>): MarcoItem[] {
  return Object.entries(notebooks)
    .flatMap(([date, notebook]) => {
      const entryItems = (notebook.timeline ?? [])
        .filter((entry) => entry.isMarco)
        .map((entry) => buildMarcoItemFromEntry(date, entry, notebook));
      const fragmentItems = (notebook.fragments ?? [])
        .filter((fragment) => fragment.isMarco)
        .map((fragment) => buildMarcoItemFromFragment(date, fragment));
      return [...entryItems, ...fragmentItems];
    })
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return (b.time ?? "").localeCompare(a.time ?? "");
    });
}

export function getAllMonths(notebooks: Record<string, DailyNotebook>): string[] {
  const months = new Set(Object.keys(notebooks).map((date) => date.slice(0, 7)));
  const now = new Date();
  months.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  return Array.from(months).sort((a, b) => b.localeCompare(a));
}

export function getMonthlyNotebookStats(
  month: string,
  notebooks: Record<string, DailyNotebook>
): MonthlyNotebookStats {
  const monthlyEntries = collectMonthlyNotebooks(month, notebooks);
  const marcos = getAllMarcoItems(notebooks).filter((item) => item.month === month);
  const peopleCounter = new Map<string, number>();
  const locationSet = new Set<string>();
  const emojiCounter = new Map<string, number>();
  const tagCounter = new Map<string, number>();
  const mediaCounts: Record<"movie" | "series" | "podcast" | "book", number> = {
    movie: 0,
    series: 0,
    podcast: 0,
    book: 0,
  };

  let completedHabits = 0;
  let totalHabits = 0;
  let metObjectives = 0;
  let totalObjectives = 0;
  let totalEntries = 0;
  let totalFragments = 0;
  let sportsCount = 0;
  let newsCount = 0;
  const coverCandidates: Array<{ photo: string; score: number }> = [];

  monthlyEntries.forEach(([date, notebook]) => {
    const habits = notebook.habits ?? [];
    const timeline = notebook.timeline ?? [];
    const multimedia = notebook.multimedia ?? [];
    const social = notebook.social ?? [];
    const tags = notebook.tags ?? [];
    const photos = notebook.photos ?? [];

    completedHabits += habits.filter((habit) => habit.completed).length;
    totalHabits += habits.length;
    metObjectives += (notebook.objectives ?? []).filter((objective) => objective.met).length;
    totalObjectives += notebook.objectives?.length ?? 0;
    totalEntries += timeline.length;
    totalFragments += notebook.fragments?.length ?? 0;
    sportsCount += timeline.filter((entry) => entry.category === "sports").length;
    newsCount += timeline.filter((entry) => entry.category === "news").length;

    multimedia.forEach((item) => {
      mediaCounts[item.type] += 1;
      addCounter(peopleCounter, item.withWho);
    });

    social.forEach((item) => {
      addCounter(peopleCounter, item.title);
      addSetValue(locationSet, item.location);
    });

    (notebook.fragments ?? []).forEach((fragment) => {
      const storyLen = (fragment.story ?? "").length;
      (fragment.people ?? []).forEach((person) => addCounter(peopleCounter, person));
      addSetValue(locationSet, fragment.locationName ?? fragment.location);
      if (fragment.coverPhoto) coverCandidates.push({ photo: fragment.coverPhoto, score: storyLen + 20 });
      (fragment.photos ?? []).forEach((photo, index) =>
        coverCandidates.push({ photo, score: storyLen - index })
      );
      (fragment.tags ?? []).forEach((tag) => addCounter(tagCounter, tag));
      addCounter(emojiCounter, fragment.emoji);
    });

    timeline.forEach((entry) => {
      if (entry.category === "local") addSetValue(locationSet, entry.title);
      addCounter(emojiCounter, entry.emoji ?? CATEGORY_COLOR_MAP[entry.category]?.emoji);
    });

    notebook.dayTags?.forEach((tag) => addCounter(tagCounter, tag));
    tags.forEach((tag) => addCounter(tagCounter, tag));
    photos.forEach((photo, index) => coverCandidates.push({ photo, score: 10 - index }));
  });

  marcos.forEach((item) => addCounter(emojiCounter, item.emoji));

  const topTags = sortByCount(tagCounter, 3).map((item) => item.name.toLowerCase());
  const generatedPhrase = topTags.length > 0
    ? `Um mes de ${topTags.join(", ")}`
    : "Um mes para revisitar";

  return {
    month,
    daysWithEntries: monthlyEntries.length,
    totalEntries,
    totalFragments,
    totalMarcos: marcos.length,
    habitCompletionRate: totalHabits > 0 ? clampPercent((completedHabits / totalHabits) * 100) : 0,
    objectiveCompletionRate: totalObjectives > 0 ? clampPercent((metObjectives / totalObjectives) * 100) : null,
    mediaCounts,
    sportsCount,
    newsCount,
    topPeople: sortByCount(peopleCounter, 5),
    uniqueLocationsCount: locationSet.size,
    dominantEmoji: sortByCount(emojiCounter, 1)[0]?.name ?? FALLBACK_EMOJI,
    generatedPhrase,
    generatedCoverPhotos: coverCandidates
      .sort((a, b) => b.score - a.score)
      .map((item) => item.photo)
      .filter((photo, index, arr) => arr.indexOf(photo) === index)
      .slice(0, 4),
    marcos,
  };
}

