import { useEffect, useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import createContextHook from "@nkzw/create-context-hook";
import { DailyNotebook, MoodEntry, MultimediaEntry, NovidadeEntry, SocialEntry, CustomHabit, TimelineEntry } from "@/types/notebook";
import { DEFAULT_HABITS } from "@/constants/notebook";
import { formatDateKey } from "@/utils/date";

const STORAGE_KEY = "daily_notebooks";
const CUSTOM_HABITS_KEY = "custom_habits";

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
    dayTags: [],
    objectives: [],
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
        habits = nb.habits.map((h) =>
          h.id === habitId ? { ...h, completed: !h.completed } : h
        );
      } else {
        const configuredHabit = [...DEFAULT_HABITS, ...customHabits].find((habit) => habit.id === habitId);
        if (!configuredHabit) return;
        habits = [...nb.habits, { ...configuredHabit, completed: true }];
      }

      updateNotebook(date, { habits });
    },
    [customHabits, getOrCreateNotebook, updateNotebook]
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

  return useMemo(() => ({
    notebooks,
    allDates,
    isLoading: notebooksQuery.isLoading,
    customHabits,
    getOrCreateNotebook,
    updateNotebook,
    updateMood,
    toggleHabit,
    addMultimedia,
    addNovidade,
    addSocial,
    updateDayCover,
    addCustomHabit,
    removeCustomHabit,
    editCustomHabit,
    getHabitStreak,
    addTimelineEntry,
    updateTimelineEntry,
    deleteTimelineEntry,
    toggleHighlight,
    closeDay,
  }), [
    notebooks,
    allDates,
    notebooksQuery.isLoading,
    customHabits,
    getOrCreateNotebook,
    updateNotebook,
    updateMood,
    toggleHabit,
    addMultimedia,
    addNovidade,
    addSocial,
    updateDayCover,
    addCustomHabit,
    removeCustomHabit,
    editCustomHabit,
    getHabitStreak,
    addTimelineEntry,
    updateTimelineEntry,
    deleteTimelineEntry,
    toggleHighlight,
    closeDay,
  ]);
});
