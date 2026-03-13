import React from "react";
import { Tabs } from "expo-router";
import { BookMarked, UserRound, BookOpenText, PenLine } from "lucide-react-native";
import { theme } from "@/constants/colors";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: theme.marbleLight,
          borderTopColor: theme.sand,
        },
        tabBarActiveTintColor: theme.deepBrown,
        tabBarInactiveTintColor: theme.taupeLight,
      }}
    >
      <Tabs.Screen
        name="perfil"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <UserRound color={color} size={22} strokeWidth={focused ? 2.4 : 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="hoje"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <BookOpenText color={color} size={24} strokeWidth={focused ? 2.4 : 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="registo"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <PenLine color={color} size={22} strokeWidth={focused ? 2.4 : 2} />
          ),
        }}
      />
      <Tabs.Screen
        name="estante"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <BookMarked color={color} size={22} strokeWidth={focused ? 2.4 : 2} />
          ),
        }}
      />
    </Tabs>
  );
}
