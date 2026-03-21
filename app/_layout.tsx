import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { NotebookProvider } from "@/providers/NotebookProvider";
import { ProfileProvider } from "@/providers/ProfileProvider";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="entries" />
      <Stack.Screen name="marcos" />
      <Stack.Screen name="caderno-mensal/[month]" />
      <Stack.Screen name="notebook/[date]" />
      <Stack.Screen name="notebook/mood/[date]" />
      <Stack.Screen name="notebook/habits/[date]" />
      <Stack.Screen name="notebook/multimedia/[date]" />
      <Stack.Screen name="notebook/novidades/[date]" />
      <Stack.Screen name="notebook/social/[date]" />
      <Stack.Screen name="notebook/fragment/[id]" />
      <Stack.Screen name="notebook/fragment/create" options={{ presentation: "modal" }} />
      <Stack.Screen name="close-day/[date]" options={{ presentation: "modal" }} />
      <Stack.Screen name="timeline-day/[date]" options={{ headerShown: true }} />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NotebookProvider>
          <ProfileProvider>
            <RootLayoutNav />
          </ProfileProvider>
        </NotebookProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
