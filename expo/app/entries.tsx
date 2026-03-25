import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  ListRenderItemInfo,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { ArrowLeft } from "lucide-react-native";
import { theme } from "@/constants/colors";
import { CATEGORY_COLOR_MAP } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { TimelineCategory } from "@/types/notebook";
import {
  DatedTimelineEntry,
  ENTRY_FILTER_OPTIONS,
  formatEntryGroupLabel,
  formatEntryTimeLabel,
  getAllTimelineEntries,
  getEntryCategoryEmoji,
  getEntryCategoryLabel,
  getEntrySubtitle,
} from "@/utils/entries";

type EntryListItem =
  | { type: "date"; date: string }
  | { type: "entry"; entry: DatedTimelineEntry };

export default function EntriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { allDates, notebooks } = useNotebooks();
  const [selectedCategories, setSelectedCategories] = useState<TimelineCategory[]>([]);

  const allEntries = useMemo(
    () => getAllTimelineEntries(allDates, notebooks),
    [allDates, notebooks]
  );

  const filteredEntries = useMemo(() => {
    if (selectedCategories.length === 0) return allEntries;
    return allEntries.filter((entry) => selectedCategories.includes(entry.category));
  }, [allEntries, selectedCategories]);

  const listItems = useMemo(() => {
    const items: EntryListItem[] = [];
    let currentDate = "";

    filteredEntries.forEach((entry) => {
      if (entry.date !== currentDate) {
        currentDate = entry.date;
        items.push({ type: "date", date: entry.date });
      }
      items.push({ type: "entry", entry });
    });

    return items;
  }, [filteredEntries]);

  const handleBack = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, [router]);

  const handleOpenNotebook = useCallback(
    (date: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({ pathname: "/notebook/[date]" as any, params: { date } });
    },
    [router]
  );

  const handleSelectAll = useCallback(() => {
    void Haptics.selectionAsync();
    setSelectedCategories([]);
  }, []);

  const handleToggleCategory = useCallback((category: TimelineCategory) => {
    void Haptics.selectionAsync();
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category]
    );
  }, []);

  const renderFilterBar = () => (
    <View style={styles.filtersStickyWrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContent}
      >
        <TouchableOpacity
          style={[styles.filterPill, selectedCategories.length === 0 && styles.filterPillAllActive]}
          onPress={handleSelectAll}
          activeOpacity={0.82}
        >
          <Text
            style={[
              styles.filterPillText,
              selectedCategories.length === 0 && styles.filterPillTextAllActive,
            ]}
          >
            Tudo
          </Text>
        </TouchableOpacity>

        {ENTRY_FILTER_OPTIONS.map((filter) => {
          const isActive = selectedCategories.includes(filter.key);
          const colors = CATEGORY_COLOR_MAP[filter.key];

          return (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterPill,
                { backgroundColor: colors?.colorLight ?? theme.cream },
                isActive && { backgroundColor: colors?.color, borderColor: colors?.color },
              ]}
              onPress={() => handleToggleCategory(filter.key)}
              activeOpacity={0.82}
            >
              <Text style={styles.filterEmoji}>{filter.emoji}</Text>
              <Text
                style={[
                  styles.filterPillText,
                  { color: colors?.color ?? theme.warmBrown },
                  isActive && styles.filterPillTextActive,
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderItem = useCallback(({ item }: ListRenderItemInfo<EntryListItem>) => {
    if (item.type === "date") {
      return (
        <View style={styles.dateHeaderWrap}>
          <Text style={styles.dateHeaderText}>{formatEntryGroupLabel(item.date)}</Text>
        </View>
      );
    }

    const entry = item.entry;
    const colors = CATEGORY_COLOR_MAP[entry.category];
    const subtitle = getEntrySubtitle(entry);
    const emoji = entry.emoji ?? getEntryCategoryEmoji(entry.category);
    const timeLabel = formatEntryTimeLabel(entry.time, entry.endTime);

    return (
      <TouchableOpacity
        style={styles.entryRow}
        onPress={() => handleOpenNotebook(entry.date)}
        activeOpacity={0.78}
        testID={`entries-item-${entry.id}`}
      >
        <View style={[styles.entryAccent, { backgroundColor: colors?.color ?? theme.warmBrown }]} />
        <View style={styles.entryCard}>
          <View style={styles.entryTopRow}>
            <View style={styles.entryTitleWrap}>
              <View style={[styles.entryEmojiWrap, { backgroundColor: colors?.colorLight ?? theme.cream }]}>
                <Text style={styles.entryEmoji}>{emoji}</Text>
              </View>
              <View style={styles.entryTextWrap}>
                <Text style={styles.entryTitle} numberOfLines={2}>
                  {entry.title}
                </Text>
                {subtitle ? (
                  <Text style={styles.entrySubtitle} numberOfLines={2}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </View>

            {timeLabel ? <Text style={styles.entryTime}>{timeLabel}</Text> : null}
          </View>

          <View style={styles.entryFooter}>
            <View style={[styles.entryTag, { backgroundColor: colors?.colorLight ?? theme.cream }]}>
              <Text style={[styles.entryTagText, { color: colors?.color ?? theme.warmBrown }]}>
                {getEntryCategoryLabel(entry.category)}
              </Text>
            </View>

            {entry.isFirstTime ? <Text style={styles.entryNewBadge}>Novo</Text> : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  }, [handleOpenNotebook]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack} testID="entries-back-button">
            <ArrowLeft size={20} color={theme.deepBrown} />
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>Todas as entradas</Text>
            <Text style={styles.headerSubtitle}>{filteredEntries.length} registos em ordem cronológica</Text>
          </View>
        </View>

        <FlatList
          data={listItems}
          renderItem={renderItem}
          keyExtractor={(item) => (item.type === "date" ? `date-${item.date}` : `${item.entry.date}-${item.entry.id}`)}
          ListHeaderComponent={renderFilterBar}
          stickyHeaderIndices={[0]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 28 }]}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {allEntries.length === 0 ? "Ainda não tens entradas registadas" : "Nenhuma entrada com esses filtros"}
              </Text>
              <Text style={styles.emptyText}>
                {allEntries.length === 0
                  ? "Adiciona registos no separador Registo e eles passam a aparecer aqui."
                  : "Experimenta limpar os filtros ou escolher outras categorias."}
              </Text>
            </View>
          }
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 18,
    backgroundColor: theme.marble,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.sand,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    letterSpacing: -0.7,
  },
  headerSubtitle: {
    fontSize: 13,
    color: theme.taupe,
    fontWeight: "600" as const,
  },
  filtersStickyWrap: {
    backgroundColor: theme.marble,
    borderBottomWidth: 1,
    borderBottomColor: theme.sand,
    paddingBottom: 14,
  },
  filtersContent: {
    paddingHorizontal: 20,
    paddingTop: 2,
    gap: 10,
  },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "transparent",
  },
  filterPillAllActive: {
    backgroundColor: theme.deepBrown,
    borderColor: theme.deepBrown,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.warmBrown,
  },
  filterPillTextActive: {
    color: theme.white,
  },
  filterPillTextAllActive: {
    color: theme.white,
  },
  filterEmoji: {
    fontSize: 14,
  },
  listContent: {
    paddingTop: 12,
  },
  dateHeaderWrap: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 10,
  },
  dateHeaderText: {
    fontSize: 17,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    letterSpacing: -0.3,
  },
  entryRow: {
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.sand,
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 3,
    flexDirection: "row",
  },
  entryAccent: {
    width: 6,
  },
  entryCard: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  entryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  entryTitleWrap: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  entryEmojiWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  entryEmoji: {
    fontSize: 20,
  },
  entryTextWrap: {
    flex: 1,
    gap: 4,
  },
  entryTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    letterSpacing: -0.2,
  },
  entrySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.darkBrown,
  },
  entryTime: {
    fontSize: 12,
    color: theme.taupe,
    fontWeight: "700" as const,
    textAlign: "right" as const,
    minWidth: 54,
  },
  entryFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  entryTag: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  entryTagText: {
    fontSize: 12,
    fontWeight: "700" as const,
  },
  entryNewBadge: {
    fontSize: 11,
    fontWeight: "800" as const,
    color: "#D4A04A",
    textTransform: "uppercase" as const,
    letterSpacing: 0.7,
  },
  emptyCard: {
    marginHorizontal: 20,
    marginTop: 28,
    borderRadius: 24,
    backgroundColor: theme.marbleLight,
    borderWidth: 1,
    borderColor: theme.sand,
    padding: 22,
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
