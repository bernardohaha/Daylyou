import { useEffect, useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import createContextHook from "@nkzw/create-context-hook";
import { DailyNotebook, MoodEntry, MultimediaEntry, NovidadeEntry, SocialEntry, CustomHabit, TimelineEntry, FragmentEntry, MonthlyNotebook } from "@/types/notebook";
import { DEFAULT_HABITS } from "@/constants/notebook";
import { formatDateKey } from "@/utils/date";
import { getAllMarcoItems, getAllMonths, getMonthlyNotebookStats, normalizeMonthlyNotebook } from "@/utils/monthlyNotebook";

const STORAGE_KEY = "daily_notebooks";
const CUSTOM_HABITS_KEY = "custom_habits";
const MONTHLY_STORAGE_KEY = "monthly_notebooks";

function createEmptyNotebook(date: string, customHabits: CustomHabit[]): DailyNotebook {
  const allHabits = [
    ...DEFAULT_HABITS,
    ...customHabits,
  ];
  return {
    date,
    dayRating: 0,
    summary: "",
    tags: [],
    photos: [],
    mood: { emotions: [], intensities: {}, note: "" },
    habits: allHabits.map((h) => ({ ...h, completed: false })),
    multimedia: [],
    novidades: [],
    social: [],
    timeline: [],
    fragments: [],
    dayTags: [],
    objectives: [],
  };
}

function normalizeFragment(fragment: Partial<FragmentEntry> | undefined, date: string): FragmentEntry {
  return {
    id: fragment?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: fragment?.date ?? date,
    createdAt: fragment?.createdAt ?? new Date().toISOString(),
    title: fragment?.title ?? "",
    emoji: fragment?.emoji ?? "✨",
    sentiment: fragment?.sentiment ?? "positivo",
    duration: fragment?.duration ?? "momento",
    story: fragment?.story ?? "",
    photos: fragment?.photos ?? [],
    people: fragment?.people ?? [],
    location: fragment?.location,
    locationName: fragment?.locationName,
    timeContext: fragment?.timeContext,
    tags: fragment?.tags ?? [],
    linkedRegistos: fragment?.linkedRegistos ?? [],
    coverPhoto: fragment?.coverPhoto,
    dateEnd: fragment?.dateEnd,
    isFirstTime: fragment?.isFirstTime,
    isMarco: fragment?.isMarco,
  };
}

function normalizeNotebook(
  notebook: Partial<DailyNotebook> | undefined,
  date: string,
  customHabits: CustomHabit[]
): DailyNotebook {
  const empty = createEmptyNotebook(date, customHabits);
  const incoming = notebook ?? {};

  return {
    ...empty,
    ...incoming,
    date,
    mood: {
      ...empty.mood,
      ...(incoming.mood ?? {}),
    },
    habits: incoming.habits ?? empty.habits,
    multimedia: incoming.multimedia ?? empty.multimedia,
    novidades: incoming.novidades ?? empty.novidades,
    social: incoming.social ?? empty.social,
    timeline: incoming.timeline ?? empty.timeline,
    fragments: (incoming.fragments ?? empty.fragments ?? []).map((fragment) =>
      normalizeFragment(fragment, date)
    ),
    tags: incoming.tags ?? empty.tags,
    photos: incoming.photos ?? empty.photos,
    dayTags: incoming.dayTags ?? empty.dayTags,
    objectives: incoming.objectives ?? empty.objectives,
  };
}

export const [NotebookProvider, useNotebooks] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [notebooks, setNotebooks] = useState<Record<string, DailyNotebook>>({});
  const [customHabits, setCustomHabits] = useState<CustomHabit[]>([]);
  const [monthlyNotebooks, setMonthlyNotebooks] = useState<Record<string, MonthlyNotebook>>({});

  const notebooksQuery = useQuery({
    queryKey: ["notebooks"],
    queryFn: async () => {
      console.log("[NotebookProvider] Loading notebooks from storage");
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Record<string, DailyNotebook>;
        console.log("[NotebookProvider] Loaded", Object.keys(parsed).length, "notebooks");
        return parsed;
      }
      return {} as Record<string, DailyNotebook>;
    },
  });

  const customHabitsQuery = useQuery({
    queryKey: ["customHabits"],
    queryFn: async () => {
      console.log("[NotebookProvider] Loading custom habits");
      const stored = await AsyncStorage.getItem(CUSTOM_HABITS_KEY);
      if (stored) {
        return JSON.parse(stored) as CustomHabit[];
      }
      return [] as CustomHabit[];
    },
  });

  const monthlyNotebooksQuery = useQuery({
    queryKey: ["monthlyNotebooks"],
    queryFn: async () => {
      console.log("[NotebookProvider] Loading monthly notebooks");
      const stored = await AsyncStorage.getItem(MONTHLY_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as Record<string, MonthlyNotebook>;
      }
      return {} as Record<string, MonthlyNotebook>;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: Record<string, DailyNotebook>) => {
      console.log("[NotebookProvider] Saving notebooks to storage");
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["notebooks"], data);
    },
  });

  const saveCustomHabitsMutation = useMutation({
    mutationFn: async (habits: CustomHabit[]) => {
      console.log("[NotebookProvider] Saving custom habits");
      await AsyncStorage.setItem(CUSTOM_HABITS_KEY, JSON.stringify(habits));
      return habits;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["customHabits"], data);
    },
  });

  const saveMonthlyMutation = useMutation({
    mutationFn: async (data: Record<string, MonthlyNotebook>) => {
      console.log("[NotebookProvider] Saving monthly notebooks");
      await AsyncStorage.setItem(MONTHLY_STORAGE_KEY, JSON.stringify(data));
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["monthlyNotebooks"], data);
    },
  });

  useEffect(() => {
    if (notebooksQuery.data) {
      setNotebooks(notebooksQuery.data);
    }
  }, [notebooksQuery.data]);

  useEffect(() => {
    if (customHabitsQuery.data) {
      setCustomHabits(customHabitsQuery.data);
    }
  }, [customHabitsQuery.data]);

  useEffect(() => {
    if (monthlyNotebooksQuery.data) {
      setMonthlyNotebooks(monthlyNotebooksQuery.data);
    }
  }, [monthlyNotebooksQuery.data]);

  const getOrCreateNotebook = useCallback(
    (date: string): DailyNotebook => {
      if (notebooks[date]) return normalizeNotebook(notebooks[date], date, customHabits);
      return createEmptyNotebook(date, customHabits);
    },
    [notebooks, customHabits]
  );

  const updateNotebook = useCallback(
    (date: string, updates: Partial<DailyNotebook>) => {
      setNotebooks((currentNotebooks) => {
        const current = normalizeNotebook(currentNotebooks[date], date, customHabits);
        const updated = { ...current, ...updates };
        const newNotebooks = { ...currentNotebooks, [date]: updated };
        saveMutation.mutate(newNotebooks);
        return newNotebooks;
      });
    },
    [customHabits, saveMutation]
  );

  const getOrCreateMonthlyNotebook = useCallback(
    (month: string): MonthlyNotebook => {
      return normalizeMonthlyNotebook(monthlyNotebooks[month], month);
    },
    [monthlyNotebooks]
  );

  const updateMonthlyNotebook = useCallback(
    (month: string, updates: Partial<MonthlyNotebook>) => {
      setMonthlyNotebooks((currentMonthly) => {
        const current = normalizeMonthlyNotebook(currentMonthly[month], month);
        const updated = { ...current, ...updates, month };
        const next = { ...currentMonthly, [month]: updated };
        saveMonthlyMutation.mutate(next);
        return next;
      });
    },
    [saveMonthlyMutation]
  );

  const updateMood = useCallback(
    (date: string, mood: MoodEntry) => {
      updateNotebook(date, { mood });
    },
    [updateNotebook]
  );

  const toggleHabit = useCallback(
    (date: string, habitId: string) => {
      const nb = getOrCreateNotebook(date);
      const existingHabit = nb.habits.find((h) => h.id === habitId);
      let habits = nb.habits;

      if (existingHabit) {
        habits = nb.habits.map((h) => {
          if (h.id !== habitId) return h;
          if (h.completed) {
            return { ...h, completed: false, detailValue: undefined };
          }
          return { ...h, completed: true, detailValue: undefined };
        });
      } else {
        const configuredHabit = [...DEFAULT_HABITS, ...customHabits].find((habit) => habit.id === habitId);
        if (!configuredHabit) return;
        habits = [
          ...nb.habits,
          {
            id: configuredHabit.id,
            name: configuredHabit.name,
            icon: configuredHabit.icon,
            completed: true,
            detailValue: undefined,
          },
        ];
      }

      updateNotebook(date, { habits });
    },
    [customHabits, getOrCreateNotebook, updateNotebook]
  );

  const setHabitDetailValue = useCallback(
    (date: string, habitId: string, detailValue: DailyNotebook["habits"][number]["detailValue"]) => {
      const nb = getOrCreateNotebook(date);
      const habits = nb.habits.map((h) => (h.id === habitId ? { ...h, detailValue } : h));
      updateNotebook(date, { habits });
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const addMultimedia = useCallback(
    (date: string, entry: MultimediaEntry) => {
      const nb = getOrCreateNotebook(date);
      updateNotebook(date, { multimedia: [...nb.multimedia, entry] });
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const addNovidade = useCallback(
    (date: string, entry: NovidadeEntry) => {
      const nb = getOrCreateNotebook(date);
      updateNotebook(date, { novidades: [...nb.novidades, entry] });
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const addSocial = useCallback(
    (date: string, entry: SocialEntry) => {
      const nb = getOrCreateNotebook(date);
      updateNotebook(date, { social: [...nb.social, entry] });
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const addFragment = useCallback(
    (date: string, entry: FragmentEntry) => {
      const nb = getOrCreateNotebook(date);
      updateNotebook(date, { fragments: [...(nb.fragments ?? []), entry] });
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const updateFragment = useCallback(
    (date: string, fragmentId: string, updates: Partial<FragmentEntry>) => {
      const nb = getOrCreateNotebook(date);
      const fragments = (nb.fragments ?? []).map((f) =>
        f.id === fragmentId ? { ...f, ...updates } : f
      );
      updateNotebook(date, { fragments });
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const deleteFragment = useCallback(
    (date: string, fragmentId: string) => {
      const nb = getOrCreateNotebook(date);
      const fragments = (nb.fragments ?? []).filter((f) => f.id !== fragmentId);
      updateNotebook(date, { fragments });
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const toggleFragmentMarco = useCallback(
    (date: string, fragmentId: string): boolean => {
      const nb = getOrCreateNotebook(date);
      const fragment = (nb.fragments ?? []).find((item) => item.id === fragmentId);
      if (!fragment) return false;

      const fragments = (nb.fragments ?? []).map((item) =>
        item.id === fragmentId ? { ...item, isMarco: !item.isMarco } : item
      );
      updateNotebook(date, { fragments });
      return true;
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const addTimelineEntry = useCallback(
    (date: string, entry: TimelineEntry) => {
      const nb = getOrCreateNotebook(date);
      const timeline = [...(nb.timeline || []), entry];
      timeline.sort((a, b) => b.time.localeCompare(a.time));
      updateNotebook(date, { timeline });
      console.log("[NotebookProvider] Added timeline entry", entry.category, entry.time);
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const updateTimelineEntry = useCallback(
    (date: string, entryId: string, updates: Partial<TimelineEntry>) => {
      const nb = getOrCreateNotebook(date);
      const timeline = (nb.timeline || []).map((e) =>
        e.id === entryId ? { ...e, ...updates } : e
      );
      timeline.sort((a, b) => b.time.localeCompare(a.time));
      updateNotebook(date, { timeline });
      console.log("[NotebookProvider] Updated timeline entry", entryId);
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const deleteTimelineEntry = useCallback(
    (date: string, entryId: string) => {
      const nb = getOrCreateNotebook(date);
      const timeline = (nb.timeline || []).filter((e) => e.id !== entryId);
      updateNotebook(date, { timeline });
      console.log("[NotebookProvider] Deleted timeline entry", entryId);
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const toggleHighlight = useCallback(
    (date: string, entryId: string): boolean => {
      const nb = getOrCreateNotebook(date);
      const timeline = nb.timeline || [];
      const entry = timeline.find((e) => e.id === entryId);
      if (!entry) return false;

      if (!entry.isHighlight) {
        const currentHighlights = timeline.filter((e) => e.isHighlight).length;
        if (currentHighlights >= 3) {
          console.log("[NotebookProvider] Max 3 highlights reached");
          return false;
        }
      }

      const updated = timeline.map((e) =>
        e.id === entryId ? { ...e, isHighlight: !e.isHighlight } : e
      );
      updateNotebook(date, { timeline: updated });
      console.log("[NotebookProvider] Toggled highlight", entryId, !entry.isHighlight);
      return true;
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const toggleMarco = useCallback(
    (date: string, entryId: string): boolean => {
      const nb = getOrCreateNotebook(date);
      const entry = (nb.timeline || []).find((item) => item.id === entryId);
      if (!entry) return false;

      const timeline = (nb.timeline || []).map((item) =>
        item.id === entryId ? { ...item, isMarco: !item.isMarco } : item
      );
      updateNotebook(date, { timeline });
      return true;
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const closeDay = useCallback(
    (date: string, data: { comment: string; rating: number; keyMoments: string[]; photos: string[]; dayTags?: string[] }) => {
      const nb = getOrCreateNotebook(date);
      const keyMomentSet = new Set(data.keyMoments);
      const syncedTimeline = (nb.timeline || []).map((entry) => ({
        ...entry,
        isHighlight: keyMomentSet.has(entry.id),
      }));

      updateNotebook(date, {
        isClosed: true,
        closedComment: data.comment,
        dayRating: data.rating,
        keyMoments: data.keyMoments,
        photos: data.photos,
        dayTags: data.dayTags ?? nb.dayTags ?? [],
        timeline: syncedTimeline,
      });
      console.log("[NotebookProvider] Day closed", date);
    },
    [getOrCreateNotebook, updateNotebook]
  );

  const updateDayCover = useCallback(
    (date: string, data: { dayRating?: number; summary?: string; tags?: string[]; photos?: string[] }) => {
      updateNotebook(date, data);
    },
    [updateNotebook]
  );

  const addCustomHabit = useCallback(
    (habit: CustomHabit) => {
      const updated = [...customHabits, habit];
      setCustomHabits(updated);
      saveCustomHabitsMutation.mutate(updated);
    },
    [customHabits, saveCustomHabitsMutation]
  );

  const removeCustomHabit = useCallback(
    (habitId: string) => {
      const updated = customHabits.filter((h) => h.id !== habitId);
      setCustomHabits(updated);
      saveCustomHabitsMutation.mutate(updated);
    },
    [customHabits, saveCustomHabitsMutation]
  );

  const editCustomHabit = useCallback(
    (habitId: string, updates: Partial<CustomHabit>) => {
      const updated = customHabits.map((h) =>
        h.id === habitId ? { ...h, ...updates } : h
      );
      setCustomHabits(updated);
      saveCustomHabitsMutation.mutate(updated);
    },
    [customHabits, saveCustomHabitsMutation]
  );

  const getHabitStreak = useCallback(
    (habitId: string): number => {
      let streak = 0;
      const now = new Date();
      for (let i = 0; i < 365; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = formatDateKey(d);
        const nb = notebooks[key];
        if (nb) {
          const habit = nb.habits.find((h) => h.id === habitId);
          if (habit?.completed) {
            streak++;
          } else {
            break;
          }
        } else {
          if (i === 0) continue;
          break;
        }
      }
      return streak;
    },
    [notebooks]
  );

  const allDates = useMemo(
    () => Object.keys(notebooks).sort((a, b) => b.localeCompare(a)),
    [notebooks]
  );

  const allMonths = useMemo(() => getAllMonths(notebooks), [notebooks]);
  const allMarcos = useMemo(() => getAllMarcoItems(notebooks), [notebooks]);

  const getMonthlyStats = useCallback(
    (month: string) => getMonthlyNotebookStats(month, notebooks),
    [notebooks]
  );

  return useMemo(() => ({
    notebooks,
    monthlyNotebooks,
    allDates,
    allMonths,
    allMarcos,
    isLoading: notebooksQuery.isLoading,
    customHabits,
    getOrCreateNotebook,
    getOrCreateMonthlyNotebook,
    getMonthlyStats,
    updateNotebook,
    updateMonthlyNotebook,
    updateMood,
    toggleHabit,
    setHabitDetailValue,
    addMultimedia,
    addNovidade,
    addSocial,
    addFragment,
    updateFragment,
    deleteFragment,
    toggleFragmentMarco,
    updateDayCover,
    addCustomHabit,
    removeCustomHabit,
    editCustomHabit,
    getHabitStreak,
    addTimelineEntry,
    updateTimelineEntry,
    deleteTimelineEntry,
    toggleHighlight,
    toggleMarco,
    closeDay,
  }), [
    notebooks,
    monthlyNotebooks,
    allDates,
    allMonths,
    allMarcos,
    notebooksQuery.isLoading,
    customHabits,
    getOrCreateNotebook,
    getOrCreateMonthlyNotebook,
    getMonthlyStats,
    updateNotebook,
    updateMonthlyNotebook,
    updateMood,
    toggleHabit,
    setHabitDetailValue,
    addMultimedia,
    addNovidade,
    addSocial,
    addFragment,
    updateFragment,
    deleteFragment,
    toggleFragmentMarco,
    updateDayCover,
    addCustomHabit,
    removeCustomHabit,
    editCustomHabit,
    getHabitStreak,
    addTimelineEntry,
    updateTimelineEntry,
    deleteTimelineEntry,
    toggleHighlight,
    toggleMarco,
    closeDay,
  ]);
});
