import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Trophy } from "lucide-react-native";
import { theme } from "@/constants/colors";
import { MARCO_FILTER_OPTIONS } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import type { MarcoFilter } from "@/types/notebook";

export default function MarcosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { allMarcos } = useNotebooks();
  const [selectedFilter, setSelectedFilter] = useState<MarcoFilter>("all");

  const filteredMarcos = useMemo(() => {
    if (selectedFilter === "all") return allMarcos;
    return allMarcos.filter((item) => item.category === selectedFilter);
  }, [allMarcos, selectedFilter]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.85}>
            <ArrowLeft size={20} color={theme.deepBrown} />
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>Os teus Marcos</Text>
            <Text style={styles.headerSubtitle}>{filteredMarcos.length} momentos que merecem revisita</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
          {MARCO_FILTER_OPTIONS.map((option) => {
            const isActive = option.key === selectedFilter;
            return (
              <TouchableOpacity key={option.key} style={[styles.filterPill, isActive && styles.filterPillActive]} onPress={() => setSelectedFilter(option.key)} activeOpacity={0.82}>
                <Text style={styles.filterEmoji}>{option.emoji}</Text>
                <Text style={[styles.filterText, isActive && styles.filterTextActive]}>{option.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
          {filteredMarcos.map((item) => (
            <TouchableOpacity
              key={`${item.source}-${item.id}`}
              style={styles.marcoCard}
              onPress={() => item.source === "fragment"
                ? router.push({ pathname: "/notebook/fragment/[id]" as any, params: { id: item.id, date: item.date } })
                : router.push({ pathname: "/notebook/[date]" as any, params: { date: item.date, entryId: item.id } })}
              activeOpacity={0.82}
            >
              <View style={styles.marcoIconWrap}>
                <Text style={styles.marcoEmoji}>{item.emoji || "🏆"}</Text>
              </View>
              <View style={styles.marcoCopy}>
                <Text style={styles.marcoTitle}>{item.title}</Text>
                <Text style={styles.marcoMeta}>{item.date} · {item.categoryLabel}</Text>
                {item.subtitle ? <Text style={styles.marcoSubtitle} numberOfLines={2}>{item.subtitle}</Text> : null}
              </View>
              <Trophy size={18} color={theme.gold} />
            </TouchableOpacity>
          ))}
          {filteredMarcos.length === 0 ? <Text style={styles.emptyText}>Ainda nao tens marcos com este filtro.</Text> : null}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.marble },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 },
  backButton: { width: 42, height: 42, borderRadius: 16, backgroundColor: theme.cream, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.sand },
  headerCopy: { flex: 1, gap: 2 },
  headerTitle: { fontSize: 26, fontWeight: "800" as const, color: theme.deepBrown },
  headerSubtitle: { fontSize: 13, color: theme.taupe, fontWeight: "600" as const },
  filtersRow: { paddingHorizontal: 20, paddingBottom: 14, gap: 8 },
  filterPill: { flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand },
  filterPillActive: { backgroundColor: theme.deepBrown, borderColor: theme.deepBrown },
  filterEmoji: { fontSize: 14 },
  filterText: { fontSize: 12, fontWeight: "700" as const, color: theme.deepBrown },
  filterTextActive: { color: theme.white },
  content: { paddingHorizontal: 20, gap: 12 },
  marcoCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 20, padding: 16, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand },
  marcoIconWrap: { width: 54, height: 54, borderRadius: 18, backgroundColor: "#FFF8E7", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.gold },
  marcoEmoji: { fontSize: 26 },
  marcoCopy: { flex: 1, gap: 3 },
  marcoTitle: { fontSize: 15, fontWeight: "800" as const, color: theme.deepBrown },
  marcoMeta: { fontSize: 12, color: theme.warmBrown, fontWeight: "700" as const },
  marcoSubtitle: { fontSize: 13, lineHeight: 19, color: theme.darkBrown },
  emptyText: { paddingTop: 24, fontSize: 14, color: theme.taupe, textAlign: "center" as const },
});
