import { CATEGORY_COLOR_MAP } from "@/constants/notebook";
import { DailyNotebook, TimelineCategory, TimelineEntry } from "@/types/notebook";
import { parseDateKey } from "@/utils/date";

export interface DatedTimelineEntry extends TimelineEntry {
  date: string;
}

const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const WEEKDAY_LONG = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MONTH_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MONTH_LONG = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const DAY_MS = 24 * 60 * 60 * 1000;

export const ENTRY_CATEGORY_META: Array<{ key: TimelineCategory; label: string; emoji: string }> = [
  { key: "sleep", label: "Sono", emoji: "😴" },
  { key: "media", label: "Media", emoji: "🎬" },
  { key: "activities", label: "Atividades", emoji: "🏃" },
  { key: "food", label: "Comida", emoji: "🍽️" },
  { key: "mood", label: "Humor", emoji: "🧠" },
  { key: "social", label: "Social", emoji: "💬" },
  { key: "local", label: "Local", emoji: "📍" },
  { key: "thought", label: "Pensamento", emoji: "💭" },
  { key: "habits", label: "Hábitos", emoji: "⚡" },
];

export const ENTRY_FILTER_OPTIONS = ENTRY_CATEGORY_META.filter(({ key }) => key !== "habits");

function getStartOfDay(date: Date): Date {
  const clone = new Date(date);
  clone.setHours(0, 0, 0, 0);
  return clone;
}

export function getAllTimelineEntries(
  allDates: string[],
  notebooks: Record<string, DailyNotebook>
): DatedTimelineEntry[] {
  return allDates
    .flatMap((date) =>
      (notebooks[date]?.timeline ?? []).map((entry) => ({
        ...entry,
        date,
      }))
    )
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return (b.time ?? "").localeCompare(a.time ?? "");
    });
}

export function formatCompactTime(time?: string): string {
  if (!time) return "";
  const [hours = "", minutes = ""] = time.split(":");
  if (!hours) return "";
  return minutes && minutes !== "00" ? `${hours}h${minutes}` : `${hours}h`;
}

export function formatEntryTimeLabel(time?: string, endTime?: string): string {
  const start = formatCompactTime(time);
  if (!start) return "";
  const end = formatCompactTime(endTime);
  return end ? `${start} → ${end}` : start;
}

export function formatEntryRelativeDate(dateKey: string, now = new Date()): string {
  const date = parseDateKey(dateKey);
  const diffDays = Math.round((getStartOfDay(now).getTime() - getStartOfDay(date).getTime()) / DAY_MS);
  if (diffDays === 0) return "Hoje";
  if (diffDays === 1) return "Ontem";
  return `${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`;
}

export function formatEntryGroupLabel(dateKey: string, now = new Date()): string {
  const date = parseDateKey(dateKey);
  const diffDays = Math.round((getStartOfDay(now).getTime() - getStartOfDay(date).getTime()) / DAY_MS);
  if (diffDays === 0) return "Hoje";
  if (diffDays === 1) return "Ontem";
  return `${WEEKDAY_LONG[date.getDay()]}, ${date.getDate()} de ${MONTH_LONG[date.getMonth()]}`;
}

export function getEntryCategoryLabel(category: TimelineCategory): string {
  return ENTRY_CATEGORY_META.find((item) => item.key === category)?.label ?? category;
}

export function getEntryCategoryEmoji(category: TimelineCategory): string {
  return ENTRY_CATEGORY_META.find((item) => item.key === category)?.emoji
    ?? CATEGORY_COLOR_MAP[category]?.emoji
    ?? "•";
}

export function getEntrySubtitle(entry: TimelineEntry): string | undefined {
  if (entry.sleepData) {
    const bedTime = formatCompactTime(entry.sleepData.bedTime);
    const wakeTime = formatCompactTime(entry.sleepData.wakeTime);
    if (bedTime && wakeTime) {
      return `${bedTime} → ${wakeTime}`;
    }
    if (bedTime) {
      return `Deitei-me às ${bedTime}`;
    }
    if (wakeTime) {
      return `Acordei às ${wakeTime}`;
    }
    if (typeof entry.sleepData.hoursSlept === "number") {
      return `${entry.sleepData.hoursSlept}h de sono`;
    }
    if (entry.sleepData.note) {
      return entry.sleepData.note;
    }
  }

  if (entry.thoughtData?.text) {
    return entry.thoughtData.text;
  }

  if (entry.mealData?.note) {
    return entry.mealData.note;
  }

  return entry.subtitle;
}
