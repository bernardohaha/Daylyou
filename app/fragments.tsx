import React, { useMemo, useState } from "react";
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookMarked } from "lucide-react-native";
import { theme } from "@/constants/colors";
import FragmentCard from "@/components/FragmentCard";
import { useNotebooks } from "@/providers/NotebookProvider";

export default function FragmentsVaultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { allDates, getOrCreateNotebook } = useNotebooks();
  const [selectedSentiment, setSelectedSentiment] = useState<string>("all");
  const [selectedDuration, setSelectedDuration] = useState<string>("all");

  const allFragments = useMemo(() => {
    return allDates
      .flatMap((date) => (getOrCreateNotebook(date).fragments ?? []).map((fragment) => ({ ...fragment, date })))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [allDates, getOrCreateNotebook]);

  const filteredFragments = useMemo(() => {
    return allFragments.filter((fragment) => {
      const sentimentOk = selectedSentiment === "all" || fragment.sentiment === selectedSentiment;
      const durationOk = selectedDuration === "all" || fragment.duration === selectedDuration;
      return sentimentOk && durationOk;
    });
  }, [allFragments, selectedDuration, selectedSentiment]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <BookMarked size={20} color={theme.warmBrown} />
          <Text style={styles.title}>Fragmentos</Text>
        </View>
        <Text style={styles.count}>{allFragments.length} no vault</Text>
      </View>

      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
          {["all", "positivo", "nostalgico", "agridoce", "dificil", "transformador"].map((item) => (
            <TouchableOpacity key={item} style={[styles.filterPill, selectedSentiment === item && styles.filterPillActive]} onPress={() => setSelectedSentiment(item)}>
              <Text style={[styles.filterText, selectedSentiment === item && styles.filterTextActive]}>{item === "all" ? "Todos" : item}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
          {["all", "flash", "momento", "capitulo"].map((item) => (
            <TouchableOpacity key={item} style={[styles.filterPill, selectedDuration === item && styles.filterPillActive]} onPress={() => setSelectedDuration(item)}>
              <Text style={[styles.filterText, selectedDuration === item && styles.filterTextActive]}>{item === "all" ? "Todas durações" : item}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {filteredFragments.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Ainda não tens fragmentos</Text>
          <Text style={styles.emptyText}>Cria o teu primeiro momento marcante no tab de registo.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
          {filteredFragments.map((fragment) => (
            <View key={fragment.id} style={styles.cardWrap}>
              <FragmentCard
                fragment={fragment}
                compact
                onPress={() => router.push({ pathname: "/notebook/fragment/[id]" as any, params: { id: fragment.id, date: fragment.date } })}
              />
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.marble },
  header: { paddingHorizontal: 20, paddingBottom: 14, gap: 4 },
  headerTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 28, fontWeight: "800" as const, color: theme.deepBrown, letterSpacing: -0.6 },
  count: { fontSize: 13, color: theme.taupe, fontWeight: "600" as const },
  filters: { gap: 10, paddingBottom: 10 },
  filtersRow: { paddingHorizontal: 20, gap: 8 },
  filterPill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand },
  filterPillActive: { backgroundColor: theme.deepBrown, borderColor: theme.deepBrown },
  filterText: { fontSize: 12, fontWeight: "700" as const, color: theme.deepBrown },
  filterTextActive: { color: theme.white },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: "800" as const, color: theme.deepBrown },
  emptyText: { fontSize: 14, color: theme.taupe, textAlign: "center" as const, lineHeight: 20 },
  grid: {
    paddingHorizontal: 20,
    gap: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  cardWrap: {
    width: "48%" as const,
    marginBottom: 12,
  },
});
