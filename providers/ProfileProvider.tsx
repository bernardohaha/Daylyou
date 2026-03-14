import { useEffect, useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import createContextHook from "@nkzw/create-context-hook";

const PROFILE_KEY = "user_profile";

interface UserProfile {
  name: string;
  avatarEmoji: string;
}

const DEFAULT_PROFILE: UserProfile = {
  name: "O meu diário",
  avatarEmoji: "📖",
};

export const [ProfileProvider, useProfile] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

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

  useEffect(() => {
    if (profileQuery.data) {
      setProfile(profileQuery.data);
    }
  }, [profileQuery.data]);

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

  return useMemo(
    () => ({
      profile,
      isLoading: profileQuery.isLoading,
      updateName,
      updateAvatar,
    }),
    [profile, profileQuery.isLoading, updateName, updateAvatar]
  );
});
