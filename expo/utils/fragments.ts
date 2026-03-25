import { CustomHabit, DailyNotebook, LinkedRegisto, TimelineEntry } from "@/types/notebook";
import { formatHabitDetailSummary, resolveHabitDetailConfig } from "@/utils/habitDetail";

export interface RegistoGroup {
  category: string;
  label: string;
  emoji: string;
  items: LinkedRegisto[];
}

function pushGroup(groups: RegistoGroup[], group: RegistoGroup): void {
  if (group.items.length > 0) {
    groups.push(group);
  }
}

function mapTimelineEntries(
  entries: TimelineEntry[],
  type: string,
  emoji: string
): LinkedRegisto[] {
  return entries.map((entry) => ({
    type,
    label: entry.title,
    emoji: entry.emoji ?? emoji,
    entryId: entry.id,
  }));
}

export function extractDayRegistos(nb: DailyNotebook, customHabits: CustomHabit[]): RegistoGroup[] {
  const groups: RegistoGroup[] = [];
  const timeline = nb.timeline ?? [];

  pushGroup(groups, {
    category: "local",
    label: "Locais",
    emoji: "📍",
    items: mapTimelineEntries(
      timeline.filter((entry) => entry.category === "local"),
      "local",
      "📍"
    ),
  });

  pushGroup(groups, {
    category: "social",
    label: "Pessoas",
    emoji: "👥",
    items: mapTimelineEntries(
      timeline.filter((entry) => entry.category === "social"),
      "social",
      "👥"
    ),
  });

  pushGroup(groups, {
    category: "activities",
    label: "Atividades",
    emoji: "🎯",
    items: mapTimelineEntries(
      timeline.filter((entry) => entry.category === "activities"),
      "activities",
      "🎯"
    ),
  });

  pushGroup(groups, {
    category: "mood",
    label: "Mood",
    emoji: "🌙",
    items: (nb.mood.emotions ?? []).map((emotion) => ({
      type: "mood",
      label: emotion,
      emoji: "🌙",
    })),
  });

  pushGroup(groups, {
    category: "habits",
    label: "Habitos concluidos",
    emoji: "⚡",
    items: (nb.habits ?? [])
      .filter((habit) => habit.completed)
      .map((habit) => {
        const cfg = resolveHabitDetailConfig(habit.id, customHabits);
        const detailNote = formatHabitDetailSummary(cfg, habit.detailValue);
        return {
          type: "habits",
          label: habit.name,
          emoji: habit.icon,
          entryId: habit.id,
          detailNote,
        };
      }),
  });

  pushGroup(groups, {
    category: "media",
    label: "Multimedia",
    emoji: "🎬",
    items: (nb.multimedia ?? []).map((media) => ({
      type: "media",
      label: media.title,
      emoji:
        media.type === "movie"
          ? "🎬"
          : media.type === "series"
            ? "📺"
            : media.type === "podcast"
              ? "🎙️"
              : "📚",
    })),
  });

  pushGroup(groups, {
    category: "food",
    label: "Refeicoes",
    emoji: "🍽️",
    items: mapTimelineEntries(
      timeline.filter((entry) => entry.category === "food"),
      "food",
      "🍽️"
    ),
  });

  pushGroup(groups, {
    category: "sports",
    label: "Desporto",
    emoji: "⚽",
    items: mapTimelineEntries(
      timeline.filter((entry) => entry.category === "sports"),
      "sports",
      "⚽"
    ),
  });

  pushGroup(groups, {
    category: "thought",
    label: "Pensamentos",
    emoji: "💭",
    items: mapTimelineEntries(
      timeline.filter((entry) => entry.category === "thought"),
      "thought",
      "💭"
    ),
  });

  return groups;
}

