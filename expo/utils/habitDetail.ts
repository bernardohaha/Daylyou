import type { CustomHabit, HabitDetailConfig, HabitDetailType, HabitEntry } from "@/types/notebook";
import {
  DEFAULT_MUSCLE_GROUPS_SUGGESTION,
  DEFAULT_READING_LIST_SUGGESTION,
  DEFAULT_HABITS,
} from "@/constants/notebook";

export function habitHasDetailTemplate(config: HabitDetailConfig | undefined): boolean {
  if (!config) return false;
  return config.type !== "none";
}

export function resolveHabitDetailConfig(
  habitId: string,
  customHabits: CustomHabit[]
): HabitDetailConfig | undefined {
  const custom = customHabits.find((c) => c.id === habitId);
  if (custom?.detailConfig) return custom.detailConfig;
  const def = DEFAULT_HABITS.find((d) => d.id === habitId);
  return def?.detailConfig;
}

export function defaultDetailConfigForType(type: Exclude<HabitDetailType, "none">): HabitDetailConfig {
  switch (type) {
    case "multi-select":
      return { type, options: [...DEFAULT_MUSCLE_GROUPS_SUGGESTION] };
    case "active-list":
      return { type, options: [...DEFAULT_READING_LIST_SUGGESTION], archived: [] };
    case "duration":
      return { type, unit: "min" };
    case "quantity":
      return { type, unit: "L" };
    case "rating":
      return { type, max: 5 };
    case "text":
      return { type };
    default:
      return { type: "none" };
  }
}

export function detailQuestionLabel(type: HabitDetailType, activeListBookTitle?: string): string {
  switch (type) {
    case "multi-select":
      return "O que fizeste hoje?";
    case "active-list":
      return activeListBookTitle
        ? `Ainda a ler «${activeListBookTitle}»?`
        : "Qual é o foco de hoje?";
    case "duration":
      return "Quanto tempo?";
    case "quantity":
      return "Quanto?";
    case "rating":
      return "Como foi?";
    case "text":
      return "Queres deixar uma nota?";
    default:
      return "";
  }
}

/** Texto compacto para pills / fragmentos / capa */
export function formatHabitDetailSummary(
  config: HabitDetailConfig | undefined,
  value: HabitEntry["detailValue"]
): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (!config || config.type === "none") return undefined;

  if (config.type === "multi-select" && Array.isArray(value)) {
    const parts = value.filter(Boolean);
    return parts.length ? parts.join(" · ") : undefined;
  }
  if (config.type === "active-list" && typeof value === "string") {
    return value.trim() || undefined;
  }
  if ((config.type === "duration" || config.type === "quantity") && typeof value === "number") {
    const u = config.unit ?? "";
    return u ? `${value} ${u}` : String(value);
  }
  if (config.type === "rating" && typeof value === "number") {
    const max = config.max ?? 5;
    return `${value}/${max}`;
  }
  if (config.type === "text" && typeof value === "string") {
    const t = value.trim();
    return t || undefined;
  }
  return undefined;
}

