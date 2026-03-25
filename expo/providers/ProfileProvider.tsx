import { useEffect, useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import createContextHook from "@nkzw/create-context-hook";
import { OBJECTIVES_PREDEFINED } from "@/constants/notebook";
import { UserObjective } from "@/types/notebook";

const PROFILE_KEY = "user_profile";
const SETTINGS_KEY = "user_settings";

interface UserProfile {
  name: string;
  avatarEmoji: string;
}

export interface UserSettings {
  contacts: string[];
  locations: string[];
  activities: Array<{ id: string; name: string; emoji: string }>;
  customEmotions: Array<{ label: string; emoji: string }>;
  objectives: UserObjective[];
  customDayTags: string[];
}

const DEFAULT_PROFILE: UserProfile = {
  name: "O meu diário",
  avatarEmoji: "📖",
};

const DEFAULT_SETTINGS: UserSettings = {
  contacts: [],
  locations: [],
  activities: [],
  customEmotions: [],
  objectives: OBJECTIVES_PREDEFINED.map((objective) => ({
    ...objective,
    isActive: false,
  })),
  customDayTags: [],
};

export const [ProfileProvider, useProfile] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);

  const profileQuery = useQuery({
    queryKey: ["userProfile"],
    queryFn: async () => {
      console.log("[ProfileProvider] Loading profile");
      const stored = await AsyncStorage.getItem(PROFILE_KEY);
      if (stored) {
        return JSON.parse(stored) as UserProfile;
      }
      return DEFAULT_PROFILE;
    },
  });

  const settingsQuery = useQuery({
    queryKey: ["userSettings"],
    queryFn: async () => {
      console.log("[ProfileProvider] Loading settings");
      const stored = await AsyncStorage.getItem(SETTINGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<UserSettings>;
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          objectives: parsed.objectives?.length
            ? parsed.objectives
            : DEFAULT_SETTINGS.objectives,
          customDayTags: parsed.customDayTags ?? [],
        } as UserSettings;
      }
      return DEFAULT_SETTINGS;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: UserProfile) => {
      console.log("[ProfileProvider] Saving profile");
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(data));
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["userProfile"], data);
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async (data: UserSettings) => {
      console.log("[ProfileProvider] Saving settings");
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["userSettings"], data);
    },
  });

  useEffect(() => {
    if (profileQuery.data) {
      setProfile(profileQuery.data);
    }
  }, [profileQuery.data]);

  useEffect(() => {
    if (settingsQuery.data) {
      setSettings(settingsQuery.data);
    }
  }, [settingsQuery.data]);

  const updateName = useCallback(
    (name: string) => {
      const updated = { ...profile, name };
      setProfile(updated);
      saveMutation.mutate(updated);
    },
    [profile, saveMutation]
  );

  const updateAvatar = useCallback(
    (avatarEmoji: string) => {
      const updated = { ...profile, avatarEmoji };
      setProfile(updated);
      saveMutation.mutate(updated);
    },
    [profile, saveMutation]
  );

  const updateSettings = useCallback(
    (updates: Partial<UserSettings>) => {
      const updated = { ...settings, ...updates };
      setSettings(updated);
      saveSettingsMutation.mutate(updated);
      console.log("[ProfileProvider] Settings updated", Object.keys(updates));
    },
    [settings, saveSettingsMutation]
  );

  const addContact = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || settings.contacts.includes(trimmed)) return;
      updateSettings({ contacts: [...settings.contacts, trimmed] });
    },
    [settings.contacts, updateSettings]
  );

  const removeContact = useCallback(
    (name: string) => {
      updateSettings({ contacts: settings.contacts.filter((c) => c !== name) });
    },
    [settings.contacts, updateSettings]
  );

  const addLocation = useCallback(
    (location: string) => {
      const trimmed = location.trim();
      if (!trimmed || settings.locations.includes(trimmed)) return;
      updateSettings({ locations: [...settings.locations, trimmed] });
    },
    [settings.locations, updateSettings]
  );

  const removeLocation = useCallback(
    (location: string) => {
      updateSettings({ locations: settings.locations.filter((l) => l !== location) });
    },
    [settings.locations, updateSettings]
  );

  const addActivity = useCallback(
    (activity: { id: string; name: string; emoji: string }) => {
      if (settings.activities.some((a) => a.id === activity.id)) return;
      updateSettings({ activities: [...settings.activities, activity] });
    },
    [settings.activities, updateSettings]
  );

  const removeActivity = useCallback(
    (activityId: string) => {
      updateSettings({ activities: settings.activities.filter((a) => a.id !== activityId) });
    },
    [settings.activities, updateSettings]
  );

  const addCustomEmotion = useCallback(
    (emotion: { label: string; emoji: string }) => {
      if (settings.customEmotions.some((e) => e.label === emotion.label)) return;
      updateSettings({ customEmotions: [...settings.customEmotions, emotion] });
    },
    [settings.customEmotions, updateSettings]
  );

  const removeCustomEmotion = useCallback(
    (label: string) => {
      updateSettings({ customEmotions: settings.customEmotions.filter((e) => e.label !== label) });
    },
    [settings.customEmotions, updateSettings]
  );

  const addObjective = useCallback(
    (objective: Omit<UserObjective, "id"> & Partial<Pick<UserObjective, "id">>) => {
      const trimmedLabel = objective.label.trim();
      if (!trimmedLabel) return;

      const objectiveId = objective.id ?? `custom_objective_${Date.now()}`;
      if (settings.objectives.some((item) => item.id === objectiveId)) return;

      updateSettings({
        objectives: [
          ...settings.objectives,
          {
            ...objective,
            id: objectiveId,
            label: trimmedLabel,
          } as UserObjective,
        ],
      });
    },
    [settings.objectives, updateSettings]
  );

  const removeObjective = useCallback(
    (id: string) => {
      const isPredefined = DEFAULT_SETTINGS.objectives.some((objective) => objective.id === id);
      if (isPredefined) {
        updateSettings({
          objectives: settings.objectives.map((objective) =>
            objective.id === id ? { ...objective, isActive: false } : objective
          ),
        });
        return;
      }

      updateSettings({ objectives: settings.objectives.filter((objective) => objective.id !== id) });
    },
    [settings.objectives, updateSettings]
  );

  const toggleObjective = useCallback(
    (id: string) => {
      updateSettings({
        objectives: settings.objectives.map((objective) =>
          objective.id === id ? { ...objective, isActive: !objective.isActive } : objective
        ),
      });
    },
    [settings.objectives, updateSettings]
  );

  const addCustomDayTag = useCallback(
    (tag: string) => {
      const trimmed = tag.trim();
      if (!trimmed || settings.customDayTags.includes(trimmed)) return;
      updateSettings({ customDayTags: [...settings.customDayTags, trimmed] });
    },
    [settings.customDayTags, updateSettings]
  );

  const removeCustomDayTag = useCallback(
    (tag: string) => {
      updateSettings({ customDayTags: settings.customDayTags.filter((item) => item !== tag) });
    },
    [settings.customDayTags, updateSettings]
  );

  return useMemo(
    () => ({
      profile,
      settings,
      isLoading: profileQuery.isLoading,
      updateName,
      updateAvatar,
      updateSettings,
      addContact,
      removeContact,
      addLocation,
      removeLocation,
      addActivity,
      removeActivity,
      addCustomEmotion,
      removeCustomEmotion,
      addObjective,
      removeObjective,
      toggleObjective,
      addCustomDayTag,
      removeCustomDayTag,
    }),
    [
      profile,
      settings,
      profileQuery.isLoading,
      updateName,
      updateAvatar,
      updateSettings,
      addContact,
      removeContact,
      addLocation,
      removeLocation,
      addActivity,
      removeActivity,
      addCustomEmotion,
      removeCustomEmotion,
      addObjective,
      removeObjective,
      toggleObjective,
      addCustomDayTag,
      removeCustomDayTag,
    ]
  );
});
