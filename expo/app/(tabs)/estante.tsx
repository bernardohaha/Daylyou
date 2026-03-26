import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { BookMarked, ChevronRight, Clock3 } from "lucide-react-native";
import MonthlyCalendar from "@/components/MonthlyCalendar";
import EntryPreviewCard from "@/components/EntryPreviewCard";
import FragmentCard from "@/components/FragmentCard";
import NotebookShelfCard from "@/components/NotebookShelfCard";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { getAllTimelineEntries } from "@/utils/entries";
import { getMonthName, getTodayKey } from "@/utils/date";

export default function ShelfTabScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { allDates, getOrCreateNotebook, isLoading, notebooks } = useNotebooks();
  const now = new Date();
  const [calYear, setCalYear] = useState<number>(now.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(now.getMonth());

  console.log("[ShelfTabScreen] Rendering shelf with", allDates.length, "stored notebooks");

  const recentDates = useMemo(() => {
    const todayKey = getTodayKey();
    const withToday = allDates.includes(todayKey) ? allDates : [todayKey, ...allDates];
    return withToday.slice(0, 8);
  }, [allDates]);

  const recentEntries = useMemo(
    () => getAllTimelineEntries(allDates, notebooks).slice(0, 20),
    [allDates, notebooks]
  );
  const recentFragments = useMemo(() => {
    return allDates
      .flatMap((date) => (getOrCreateNotebook(date).fragments ?? []).map((fragment) => ({ ...fragment, date })))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 12);
  }, [allDates, getOrCreateNotebook]);

  const handlePrevMonth = useCallback(() => {
    void Haptics.selectionAsync();
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((value) => value - 1);
      return;
    }
    setCalMonth((value) => value - 1);
  }, [calMonth]);

  const handleNextMonth = useCallback(() => {
    void Haptics.selectionAsync();
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((value) => value + 1);
      return;
    }
    setCalMonth((value) => value + 1);
  }, [calMonth]);

  const handleOpenNotebook = useCallback(
    (date: string) => {
      console.log("[ShelfTabScreen] Opening notebook", date);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({ pathname: "/notebook/[date]" as any, params: { date } });
    },
    [router]
  );

  const handleOpenEntries = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/entries");
  }, [router]);

  const handleOpenFragments = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/fragments");
  }, [router]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}> 
      <StatusBar barStyle="dark-content" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Revisita os teus dias</Text>
          <Text style={styles.heroText}>
            Explora o teu calendário, abre qualquer dia e reencontra os momentos que guardaste.
          </Text>
          <View style={styles.heroMetaRow}>
            <Text style={styles.heroMetaText}>{getMonthName(calMonth)} {calYear}</Text>
            <Text style={styles.heroMetaText}>{allDates.length} dias registados</Text>
          </View>
        </View>

        <MonthlyCalendar
          year={calYear}
          month={calMonth}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onSelectDate={handleOpenNotebook}
        />

        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <BookMarked size={17} color={theme.warmBrown} />
              <Text style={styles.sectionTitle}>Capas recentes</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Swipe pelos dias mais recentes</Text>
          </View>

          {recentDates.length === 0 && !isLoading ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Ainda não tens notebooks guardados</Text>
              <Text style={styles.emptyText}>Cria o teu primeiro registo em Hoje e ele aparece logo aqui.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carouselContent}
              decelerationRate="fast"
              testID="recent-notebooks-carousel"
            >
              {recentDates.map((date) => (
                <NotebookShelfCard
                  key={date}
                  date={date}
                  notebook={getOrCreateNotebook(date)}
                  onPress={() => handleOpenNotebook(date)}
                  compact
                />
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.recentSection}>
          <TouchableOpacity
            style={styles.sectionHeaderButton}
            onPress={handleOpenFragments}
            activeOpacity={0.78}
            testID="fragments-link"
          >
            <View style={styles.sectionHeaderCopy}>
              <View style={styles.sectionTitleRow}>
                <BookMarked size={17} color={theme.warmBrown} />
                <Text style={styles.sectionTitle}>Fragmentos</Text>
              </View>
              <Text style={styles.sectionSubtitle}>Todos os teus momentos guardados</Text>
            </View>
            <View style={styles.sectionChevron}>
              <ChevronRight size={18} color={theme.deepBrown} />
            </View>
          </TouchableOpacity>

          {recentFragments.length === 0 && !isLoading ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Ainda não tens fragmentos criados</Text>
              <Text style={styles.emptyText}>Quando guardares momentos marcantes, aparecem logo aqui.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.entriesCarouselContent}
              decelerationRate="fast"
              testID="recent-fragments-carousel"
            >
              {recentFragments.map((fragment) => (
                <View key={`${fragment.date}-${fragment.id}`} style={styles.fragmentCardWrap}>
                  <FragmentCard
                    fragment={fragment}
                    compact
                    onPress={() =>
                      router.push({
                        pathname: "/notebook/fragment/[id]" as any,
                        params: { id: fragment.id, date: fragment.date },
                      })
                    }
                  />
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.recentSection}>
          <TouchableOpacity
            style={styles.sectionHeaderButton}
            onPress={handleOpenEntries}
            activeOpacity={0.78}
            testID="recent-entries-link"
          >
            <View style={styles.sectionHeaderCopy}>
              <View style={styles.sectionTitleRow}>
                <Clock3 size={17} color={theme.warmBrown} />
                <Text style={styles.sectionTitle}>Entradas recentes</Text>
              </View>
              <Text style={styles.sectionSubtitle}>As últimas 20 entradas de todos os dias</Text>
            </View>
            <View style={styles.sectionChevron}>
              <ChevronRight size={18} color={theme.deepBrown} />
            </View>
          </TouchableOpacity>

          {recentEntries.length === 0 && !isLoading ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Ainda não tens entradas recentes</Text>
              <Text style={styles.emptyText}>Quando começares a registar o teu dia, elas aparecem logo aqui.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.entriesCarouselContent}
              decelerationRate="fast"
              testID="recent-entries-carousel"
            >
              {recentEntries.map((entry) => (
                <EntryPreviewCard
                  key={`${entry.date}-${entry.id}`}
                  entry={entry}
                />
              ))}
            </ScrollView>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 12,
    gap: 18,
  },
  heroCard: {
    marginHorizontal: 20,
    borderRadius: 28,
    backgroundColor: theme.marbleLight,
    padding: 22,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 12,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    letterSpacing: -0.7,
  },
  heroText: {
    fontSize: 15,
    lineHeight: 22,
    color: theme.darkBrown,
  },
  heroMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  heroMetaText: {
    fontSize: 12,
    color: theme.taupe,
    fontWeight: "600" as const,
    textTransform: "uppercase" as const,
    letterSpacing: 0.6,
  },
  recentSection: {
    gap: 14,
    paddingBottom: 2,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    gap: 4,
  },
  sectionHeaderButton: {
    marginHorizontal: 20,
    borderRadius: 22,
    paddingHorizontal: 2,
    paddingVertical: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionHeaderCopy: {
    flex: 1,
    gap: 4,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: theme.taupe,
  },
  sectionChevron: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.sand,
  },
  carouselContent: {
    paddingHorizontal: 20,
    gap: 14,
  },
  entriesCarouselContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  fragmentCardWrap: {
    width: 180,
  },
  emptyCard: {
    marginHorizontal: 20,
    padding: 22,
    borderRadius: 22,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.darkBrown,
  },
});
