import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { BookMarked, ChevronRight, Clock3, LibraryBig, Trophy } from "lucide-react-native";
import { Image } from "expo-image";
import MonthlyCalendar from "@/components/MonthlyCalendar";
import EntryPreviewCard from "@/components/EntryPreviewCard";
import NotebookShelfCard from "@/components/NotebookShelfCard";
import FragmentCard from "@/components/FragmentCard";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { getAllTimelineEntries } from "@/utils/entries";
import { formatMonthKey, formatMonthLabel, getMonthName, getTodayKey } from "@/utils/date";

export default function ShelfTabScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { allDates, allMarcos, allMonths, getMonthlyStats, getOrCreateMonthlyNotebook, getOrCreateNotebook, isLoading, notebooks } = useNotebooks();
  const now = new Date();
  const currentMonth = formatMonthKey(now);
  const [calYear, setCalYear] = useState<number>(now.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(now.getMonth());
  const currentMonthlyStats = useMemo(() => getMonthlyStats(currentMonth), [currentMonth, getMonthlyStats]);
  const currentMonthlyNotebook = getOrCreateMonthlyNotebook(currentMonth);
  const currentMonthlyPhotos = currentMonthlyNotebook.coverPhotos.length > 0
    ? currentMonthlyNotebook.coverPhotos
    : currentMonthlyStats.generatedCoverPhotos;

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
  const allFragments = useMemo(() => {
    return allDates
      .flatMap((date) => {
        const nb = getOrCreateNotebook(date);
        return (nb?.fragments ?? []).map((fragment) => ({ ...fragment, date }));
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10);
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

  const handleOpenMonthly = useCallback((month: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/caderno-mensal/[month]" as any, params: { month } });
  }, [router]);

  const handleOpenMarcos = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/marcos");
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
          <View style={styles.heroBadge}>
            <LibraryBig size={15} color={theme.deepBrown} />
            <Text style={styles.heroBadgeText}>Estante</Text>
          </View>
          <Text style={styles.heroTitle}>Revisita os teus dias</Text>
          <Text style={styles.heroText}>
            O calendário continua aqui. Toca num dia para abrir o notebook desse momento e, no fundo, percorre as capas recentes com swipe horizontal.
          </Text>
          <View style={styles.heroMetaRow}>
            <Text style={styles.heroMetaText}>{getMonthName(calMonth)} {calYear}</Text>
            <Text style={styles.heroMetaText}>{allDates.length} dias registados</Text>
          </View>
        </View>

        <View style={styles.monthlyEntrySection}>
          <TouchableOpacity style={styles.monthlyHeroCard} onPress={() => handleOpenMonthly(currentMonth)} activeOpacity={0.86}>
            <View style={styles.monthlyHeroCopy}>
              <Text style={styles.monthlyHeroEyebrow}>🗓️ {formatMonthLabel(currentMonth)}</Text>
              <Text style={styles.monthlyHeroTitle}>{currentMonthlyNotebook.coverPhrase ?? currentMonthlyStats.generatedPhrase}</Text>
              <Text style={styles.monthlyHeroMeta}>{currentMonthlyStats.totalMarcos} marcos · {currentMonthlyStats.totalFragments} fragmentos</Text>
            </View>
            <View style={styles.monthlyHeroGrid}>
              {currentMonthlyPhotos.slice(0, 4).map((photo) => (
                <Image key={photo} source={{ uri: photo }} style={styles.monthlyHeroPhoto} contentFit="cover" />
              ))}
              {currentMonthlyPhotos.length === 0 ? <View style={styles.monthlyHeroPlaceholder}><Text style={styles.monthlyHeroPlaceholderText}>{currentMonthlyStats.dominantEmoji}</Text></View> : null}
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.marcosEntryCard} onPress={handleOpenMarcos} activeOpacity={0.86}>
            <View style={styles.marcosEntryIcon}>
              <Trophy size={18} color={theme.deepBrown} />
            </View>
            <View style={styles.marcosEntryCopy}>
              <Text style={styles.marcosEntryTitle}>Os teus Marcos</Text>
              <Text style={styles.marcosEntryText}>{allMarcos.length} momentos que te marcaram</Text>
            </View>
            <ChevronRight size={18} color={theme.deepBrown} />
          </TouchableOpacity>
        </View>

        <MonthlyCalendar
          year={calYear}
          month={calMonth}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onSelectDate={handleOpenNotebook}
        />

        <View style={styles.recentSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthPillsRow}>
            {allMonths.map((month) => {
              const isCurrent = month === currentMonth;
              return (
                <TouchableOpacity key={month} style={[styles.monthPill, isCurrent && styles.monthPillActive]} onPress={() => handleOpenMonthly(month)} activeOpacity={0.82}>
                  <Text style={[styles.monthPillText, isCurrent && styles.monthPillTextActive]}>{formatMonthLabel(month)}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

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
                  onPress={() => handleOpenNotebook(entry.date)}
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
              <Text style={styles.sectionSubtitle}>O teu vault de memorias</Text>
            </View>
            <View style={styles.sectionChevron}>
              <ChevronRight size={18} color={theme.deepBrown} />
            </View>
          </TouchableOpacity>

          {allFragments.length === 0 && !isLoading ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Ainda não tens fragmentos</Text>
              <Text style={styles.emptyText}>Cria o teu primeiro momento marcante no tab de registo.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.fragmentsCarouselContent}
              decelerationRate="fast"
              testID="fragments-carousel"
            >
              {allFragments.map((fragment) => (
                <View key={fragment.id} style={styles.fragmentCardWrap}>
                  <FragmentCard
                    fragment={fragment}
                    compact
                    onPress={() => router.push({ pathname: "/notebook/fragment/[id]" as any, params: { id: fragment.id, date: fragment.date } })}
                  />
                </View>
              ))}
              <TouchableOpacity
                style={styles.verTodosCard}
                onPress={handleOpenFragments}
                activeOpacity={0.85}
              >
                <Text style={styles.verTodosTitle}>Ver todos</Text>
                <Text style={styles.verTodosText}>Abre a galeria completa</Text>
              </TouchableOpacity>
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
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: theme.cream,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroBadgeText: {
    fontSize: 12,
    color: theme.deepBrown,
    fontWeight: "700" as const,
    textTransform: "uppercase" as const,
    letterSpacing: 0.8,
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
  monthlyEntrySection: {
    gap: 12,
    paddingHorizontal: 20,
  },
  monthlyHeroCard: {
    borderRadius: 26,
    padding: 18,
    backgroundColor: "#FFF8E7",
    borderWidth: 1,
    borderColor: theme.gold,
    gap: 14,
  },
  monthlyHeroCopy: {
    gap: 4,
  },
  monthlyHeroEyebrow: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.warmBrown,
    textTransform: "uppercase" as const,
  },
  monthlyHeroTitle: {
    fontSize: 19,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  monthlyHeroMeta: {
    fontSize: 13,
    color: theme.darkBrown,
  },
  monthlyHeroGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  monthlyHeroPhoto: {
    width: "48%" as const,
    aspectRatio: 1,
    borderRadius: 14,
    backgroundColor: theme.cream,
  },
  monthlyHeroPlaceholder: {
    width: "100%" as const,
    borderRadius: 14,
    paddingVertical: 22,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  monthlyHeroPlaceholderText: {
    fontSize: 34,
  },
  marcosEntryCard: {
    borderRadius: 22,
    padding: 18,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.sand,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  marcosEntryIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: theme.goldLight,
    alignItems: "center",
    justifyContent: "center",
  },
  marcosEntryCopy: {
    flex: 1,
    gap: 3,
  },
  marcosEntryTitle: {
    fontSize: 17,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  marcosEntryText: {
    fontSize: 13,
    color: theme.darkBrown,
  },
  recentSection: {
    gap: 14,
    paddingBottom: 2,
  },
  monthPillsRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  monthPill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  monthPillActive: {
    backgroundColor: theme.deepBrown,
    borderColor: theme.deepBrown,
  },
  monthPillText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  monthPillTextActive: {
    color: theme.white,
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
  fragmentsCarouselContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  fragmentCardWrap: {
    width: 236,
  },
  verTodosCard: {
    width: 144,
    borderRadius: 20,
    padding: 18,
    backgroundColor: theme.goldLight,
    borderWidth: 1,
    borderColor: theme.gold,
    justifyContent: "space-between",
  },
  verTodosTitle: {
    fontSize: 16,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  verTodosText: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.darkBrown,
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
