import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { BookOpen, LayoutGrid, ListChecks, Star, Trash2, Trophy } from "lucide-react-native";
import Swipeable from "react-native-gesture-handler/Swipeable";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { getTodayKey, isToday } from "@/utils/date";
import FragmentCard from "@/components/FragmentCard";
import {
  BLOCK_SUGGESTIONS,
  CATEGORY_COLOR_MAP,
  CONVERSATIONAL_LABELS,
  DAY_BLOCK_CONFIG,
  EXTRA_CATEGORIES,
  QUICK_CATEGORIES,
} from "@/constants/notebook";
import { TimelineCategory, TimelineEntry } from "@/types/notebook";
import GuidedFlowCarousel from "@/components/GuidedFlowCarousel";
import MiniWeekCalendar from "@/components/MiniWeekCalendar";
import QuickRegistrationModal from "@/components/QuickRegistrationModal";
import SaveToast from "@/components/SaveToast";

type BlockKey = "morning" | "afternoon" | "night";
type SuggestionItem = (typeof BLOCK_SUGGESTIONS)[BlockKey][number];

type TimelineRow =
  | { key: string; type: "header"; blockKey: BlockKey }
  | { key: string; type: "suggestions"; blockKey: BlockKey; suggestions: SuggestionItem[]; showCloseDay: boolean }
  | { key: string; type: "empty"; blockKey: BlockKey }
  | { key: string; type: "entry"; blockKey: BlockKey; entry: TimelineEntry };

const BLOCK_ORDER: BlockKey[] = ["morning", "afternoon", "night"];

function getEntryDayPart(entry: TimelineEntry): BlockKey {
  if (entry.dayPart) return entry.dayPart;
  if (entry.time && entry.time.includes(":")) {
    const hour = parseInt(entry.time.split(":")[0], 10);
    if (!Number.isNaN(hour)) {
      if (hour >= 5 && hour < 13) return "morning";
      if (hour >= 13 && hour < 21) return "afternoon";
      return "night";
    }
  }
  return "afternoon";
}

function formatTimeDisplay(entry: TimelineEntry): string {
  if (!entry.time || entry.time.length === 0) return "";
  const [startHour, startMinute] = entry.time.split(":");
  const start = `${startHour}h${startMinute && startMinute !== "00" ? startMinute : ""}`;
  if (entry.endTime) {
    const [endHour, endMinute] = entry.endTime.split(":");
    const end = `${endHour}h${endMinute && endMinute !== "00" ? endMinute : ""}`;
    return `${start} → ${end}`;
  }
  return start;
}

function getConversationalTitle(entry: TimelineEntry): string {
  const conversational = CONVERSATIONAL_LABELS[entry.category];
  if (!conversational) return entry.title;
  return conversational.timelinePrefix(entry.title, entry.subtitle);
}

function buildBlockEntries(timeline: TimelineEntry[]): Record<BlockKey, TimelineEntry[]> {
  const blocks: Record<BlockKey, TimelineEntry[]> = {
    morning: [],
    afternoon: [],
    night: [],
  };

  timeline.forEach((entry) => {
    const blockKey = getEntryDayPart(entry);
    blocks[blockKey].push(entry);
  });

  return blocks;
}

function buildTimelineRows(
  blockEntries: Record<BlockKey, TimelineEntry[]>,
  isClosed?: boolean
): TimelineRow[] {
  const rows: TimelineRow[] = [];

  BLOCK_ORDER.forEach((blockKey) => {
    rows.push({ key: `header-${blockKey}`, type: "header", blockKey });

    const entries = blockEntries[blockKey];
    const suggestions = BLOCK_SUGGESTIONS[blockKey].filter(
      (suggestion) => !entries.some((entry) => entry.category === suggestion.matchCategory)
    );
    const showCloseDay = blockKey === "night" && !isClosed;

    if (suggestions.length > 0 || showCloseDay) {
      rows.push({
        key: `suggestions-${blockKey}`,
        type: "suggestions",
        blockKey,
        suggestions,
        showCloseDay,
      });
    }

    if (entries.length === 0) {
      rows.push({ key: `empty-${blockKey}`, type: "empty", blockKey });
      return;
    }

    entries.forEach((entry) => {
      rows.push({
        key: `entry-${entry.id}`,
        type: "entry",
        blockKey,
        entry,
      });
    });
  });

  return rows;
}

export default function RegistoTabScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    deleteTimelineEntry,
    getOrCreateNotebook,
    toggleHighlight,
    toggleMarco,
  } = useNotebooks();

  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const notebook = getOrCreateNotebook(selectedDate);

  const { width: screenWidth } = useWindowDimensions();
  const carouselWidth = screenWidth - 40;

  const [activeCategory, setActiveCategory] = useState<TimelineCategory | null>(null);
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [showGuidedFlow, setShowGuidedFlow] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [showSaveToast, setShowSaveToast] = useState(false);
  const carouselScrollRef = useRef<ScrollView>(null);
  const saveToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swipeableRefs = useRef<Record<string, Swipeable | null>>({});

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const timelineAnimations = useRef<Record<string, Animated.Value>>({});

  const timeline = useMemo(() => notebook.timeline ?? [], [notebook.timeline]);
  const fragments = useMemo(() => notebook.fragments ?? [], [notebook.fragments]);
  const blockEntries = useMemo(() => buildBlockEntries(timeline), [timeline]);
  const baseTimelineRows = useMemo(
    () => buildTimelineRows(blockEntries, notebook.isClosed),
    [blockEntries, notebook.isClosed]
  );
  const fragmentCount = fragments.length;

  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [selectedDate, fadeAnim]);

  useEffect(() => {
    return () => {
      if (saveToastTimerRef.current) {
        clearTimeout(saveToastTimerRef.current);
      }
    };
  }, []);

  const showTransientSaveToast = useCallback(() => {
    setShowSaveToast(true);
    if (saveToastTimerRef.current) {
      clearTimeout(saveToastTimerRef.current);
    }
    saveToastTimerRef.current = setTimeout(() => {
      setShowSaveToast(false);
      saveToastTimerRef.current = null;
    }, 1500);
  }, []);

  const closeSwipeable = useCallback((entryId: string) => {
    swipeableRefs.current[entryId]?.close();
  }, []);

  const handleSelectDate = useCallback((dateKey: string) => {
    setSelectedDate(dateKey);
  }, []);

  const handleCategoryPress = useCallback((key: TimelineCategory) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveCategory(key);
    setEditingEntry(null);
    setShowQuickModal(true);
  }, []);

  const handleOpenGuided = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowGuidedFlow(true);
  }, []);

  const handleQuickModalClose = useCallback(() => {
    setShowQuickModal(false);
    setActiveCategory(null);
    setEditingEntry(null);
  }, []);

  const handleQuickSaved = useCallback((entry: TimelineEntry) => {
    if (!timelineAnimations.current[entry.id]) {
      timelineAnimations.current[entry.id] = new Animated.Value(0);
    }
    Animated.spring(timelineAnimations.current[entry.id], {
      toValue: 1,
      useNativeDriver: true,
      tension: 60,
      friction: 8,
    }).start();
    showTransientSaveToast();
  }, [showTransientSaveToast]);

  const handleGuidedComplete = useCallback((entries: TimelineEntry[]) => {
    entries.forEach((entry) => {
      if (!timelineAnimations.current[entry.id]) {
        timelineAnimations.current[entry.id] = new Animated.Value(0);
      }
      Animated.spring(timelineAnimations.current[entry.id], {
        toValue: 1,
        useNativeDriver: true,
        tension: 60,
        friction: 8,
      }).start();
    });
  }, []);

  const handleCloseDay = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    router.push({ pathname: "/close-day/[date]" as any, params: { date: selectedDate } });
  }, [router, selectedDate]);

  const handleCreateFragment = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: "/notebook/fragment/create" as any, params: { date: selectedDate } });
  }, [router, selectedDate]);

  const handleEntryPress = useCallback((entry: TimelineEntry) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveCategory(entry.category);
    setEditingEntry(entry);
    setShowQuickModal(true);
  }, []);

  const handleSuggestionPress = useCallback((category: TimelineCategory) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveCategory(category);
    setEditingEntry(null);
    setShowQuickModal(true);
  }, []);

  const handleDeleteEntry = useCallback((entryId: string) => {
    closeSwipeable(entryId);
    Alert.alert(
      "Eliminar entrada",
      "Tens a certeza que queres eliminar esta entrada?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            deleteTimelineEntry(selectedDate, entryId);
          },
        },
      ]
    );
  }, [closeSwipeable, deleteTimelineEntry, selectedDate]);

  const handleToggleHighlight = useCallback((entryId: string) => {
    closeSwipeable(entryId);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const success = toggleHighlight(selectedDate, entryId);
    if (!success) {
      Alert.alert(
        "Limite atingido",
        "Já tens 3 momentos destacados hoje. Remove um para adicionar outro.",
        [{ text: "OK" }]
      );
    }
  }, [closeSwipeable, selectedDate, toggleHighlight]);

  const handleToggleMarco = useCallback((entryId: string) => {
    closeSwipeable(entryId);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleMarco(selectedDate, entryId);
  }, [closeSwipeable, selectedDate, toggleMarco]);

  const getTimelineAnim = useCallback((id: string): Animated.Value => {
    if (!timelineAnimations.current[id]) {
      timelineAnimations.current[id] = new Animated.Value(1);
    }
    return timelineAnimations.current[id];
  }, []);

  const handleCarouselScroll = useCallback((event: any) => {
    const page = Math.round(event.nativeEvent.contentOffset.x / carouselWidth);
    setCurrentPage(page);
  }, [carouselWidth]);

  const allCategories = useMemo(() => [...QUICK_CATEGORIES, ...EXTRA_CATEGORIES], []);
  const categoryPages = useMemo(() => {
    const pages: typeof allCategories[] = [];
    for (let index = 0; index < allCategories.length; index += 6) {
      pages.push(allCategories.slice(index, index + 6));
    }
    return pages;
  }, [allCategories]);

  const renderLeftSwipeAction = useCallback((entry: TimelineEntry) => {
    const isHighlighted = entry.isHighlight || false;
    const isMarco = entry.isMarco || false;
    return (
      <View style={styles.swipeActionsRow}>
        <TouchableOpacity
          style={[styles.swipeAction, styles.highlightAction, isHighlighted && styles.highlightActionActive]}
          onPress={() => handleToggleHighlight(entry.id)}
          activeOpacity={0.85}
        >
          <Star
            size={18}
            color={isHighlighted ? theme.deepBrown : theme.white}
            fill={isHighlighted ? theme.deepBrown : "transparent"}
          />
          <Text style={[styles.swipeActionText, isHighlighted && styles.highlightActionTextActive]}>
            {isHighlighted ? "Retirar" : "Destaque"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.swipeAction, styles.marcoAction, isMarco && styles.marcoActionActive]}
          onPress={() => handleToggleMarco(entry.id)}
          activeOpacity={0.85}
        >
          <Trophy size={18} color={isMarco ? theme.deepBrown : theme.white} />
          <Text style={[styles.swipeActionText, isMarco && styles.highlightActionTextActive]}>
            {isMarco ? "Remover" : "Marco"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }, [handleToggleHighlight, handleToggleMarco]);

  const renderRightSwipeAction = useCallback((entry: TimelineEntry) => (
    <TouchableOpacity
      style={[styles.swipeAction, styles.deleteAction]}
      onPress={() => handleDeleteEntry(entry.id)}
      activeOpacity={0.85}
    >
      <Trash2 size={18} color={theme.white} />
      <Text style={styles.swipeActionText}>Apagar</Text>
    </TouchableOpacity>
  ), [handleDeleteEntry]);

  const renderTimelineEntry = useCallback(
    (entry: TimelineEntry, blockKey: BlockKey) => {
      const blockConfig = DAY_BLOCK_CONFIG[blockKey];
      const catColors = CATEGORY_COLOR_MAP[entry.category];
      const anim = getTimelineAnim(entry.id);
      const timeStr = formatTimeDisplay(entry);
      const convTitle = getConversationalTitle(entry);
      const isHighlighted = entry.isHighlight || false;
      const isMarco = entry.isMarco || false;

      return (
        <Swipeable
          ref={(instance) => {
            swipeableRefs.current[entry.id] = instance;
          }}
          friction={2}
          leftThreshold={54}
          rightThreshold={54}
          overshootLeft={false}
          overshootRight={false}
          renderLeftActions={() => renderLeftSwipeAction(entry)}
          renderRightActions={() => renderRightSwipeAction(entry)}
        >
          <Animated.View
            style={[
              styles.timelineItem,
              styles.timelineEntryRow,
              { backgroundColor: blockConfig.bg },
              {
                opacity: anim,
                transform: [
                  {
                    translateY: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-16, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.timelineLeft}>
              {timeStr ? (
                <Text style={styles.timelineTime}>{timeStr}</Text>
              ) : (
                <View style={styles.timelineTimePlaceholder} />
              )}
              <View style={[styles.timelineNode, { backgroundColor: catColors?.color ?? theme.warmBrown }]}>
                <Text style={styles.timelineNodeEmoji}>{entry.emoji ?? catColors?.emoji ?? "•"}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.timelineCard,
                { borderLeftColor: catColors?.color ?? theme.warmBrown },
                isHighlighted && {
                  borderColor: catColors?.color ?? theme.warmBrown,
                  borderWidth: 1.5,
                },
                isMarco && styles.timelineCardMarco,
              ]}
              onPress={() => handleEntryPress(entry)}
              activeOpacity={0.82}
              testID={`timeline-entry-${entry.id}`}
            >
              <View style={styles.timelineCardHeader}>
                <View style={styles.timelineTitleRow}>
                  <Text style={styles.timelineTitle} numberOfLines={2}>{convTitle}</Text>
                  {isMarco && (
                    <View style={styles.marcoBadge}>
                      <Text style={styles.marcoBadgeText}>🏆 Marco</Text>
                    </View>
                  )}
                  {entry.isFirstTime && (
                    <View style={styles.firstTimeBadge}>
                      <Text style={styles.firstTimeBadgeText}>✨ Novo</Text>
                    </View>
                  )}
                </View>
              </View>
              {entry.subtitle && (
                <Text style={styles.timelineSubtitle} numberOfLines={1}>{entry.subtitle}</Text>
              )}
              <View style={styles.timelineMetaRow}>
                <View style={[styles.timelineCatTag, { backgroundColor: catColors?.colorLight ?? theme.cream }]}>
                  <Text style={[styles.timelineCatTagText, { color: catColors?.color ?? theme.warmBrown }]}>
                    {allCategories.find((category) => category.key === entry.category)?.label ?? entry.category}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </Swipeable>
      );
    },
    [
      allCategories,
      getTimelineAnim,
      handleEntryPress,
      renderLeftSwipeAction,
      renderRightSwipeAction,
    ]
  );

  const renderTimelineRow = useCallback(
    (item: TimelineRow) => {
      const blockConfig = DAY_BLOCK_CONFIG[item.blockKey];

      if (item.type === "header") {
        const count = blockEntries[item.blockKey].length;
        return (
          <View style={[styles.dayBlockHeaderRow, { backgroundColor: blockConfig.bg }]}>
            <Text style={styles.blockEmoji}>{blockConfig.emoji}</Text>
            <Text style={[styles.blockLabel, { color: blockConfig.accent }]}>{blockConfig.label}</Text>
            <Text style={styles.blockHours}>
              {blockConfig.hours[0]}h – {blockConfig.hours[1]}h
            </Text>
            {count > 0 && (
              <View style={[styles.blockBadge, { backgroundColor: blockConfig.accent }]}>
                <Text style={styles.blockBadgeText}>{count}</Text>
              </View>
            )}
          </View>
        );
      }

      if (item.type === "suggestions") {
        return (
          <View style={[styles.dayBlockBodyRow, { backgroundColor: blockConfig.bg }]}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestionsRow}
            >
              {item.suggestions.map((suggestion, index) => (
                <TouchableOpacity
                  key={`${item.blockKey}-${suggestion.category}-${index}`}
                  style={[styles.suggestionChip, { borderColor: blockConfig.bgDark }]}
                  onPress={() => handleSuggestionPress(suggestion.category)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.suggestionEmoji}>{suggestion.emoji}</Text>
                  <Text style={[styles.suggestionText, { color: blockConfig.accent }]}>{suggestion.text}</Text>
                </TouchableOpacity>
              ))}
              {item.showCloseDay && (
                <TouchableOpacity
                  style={[styles.suggestionChip, styles.closeDaySuggestion, { borderColor: blockConfig.bgDark }]}
                  onPress={handleCloseDay}
                  activeOpacity={0.7}
                >
                  <Text style={styles.suggestionEmoji}>✨</Text>
                  <Text style={[styles.suggestionText, { color: blockConfig.accent }]}>Fechar o dia</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        );
      }

      if (item.type === "empty") {
        return (
          <View style={[styles.dayBlockBodyRow, styles.emptyBlockRow, { backgroundColor: blockConfig.bg }]}>
            <Text style={[styles.blockEmptyCta, { color: blockConfig.accent }]}>{blockConfig.emptyCta}</Text>
          </View>
        );
      }

      return renderTimelineEntry(item.entry, item.blockKey);
    },
    [blockEntries, handleCloseDay, handleSuggestionPress, renderTimelineEntry]
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <MiniWeekCalendar
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          weekOffset={weekOffset}
          onChangeWeek={setWeekOffset}
        />

        <Animated.View style={{ opacity: fadeAnim }}>
          {isToday(selectedDate) && (
            <View style={styles.todayBadge}>
              <View style={styles.todayDot} />
              <Text style={styles.todayText}>HOJE</Text>
            </View>
          )}

          <View style={styles.categoriesSection}>
            <Text style={styles.sectionTitle}>Registo rápido</Text>

            <ScrollView
              ref={carouselScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={handleCarouselScroll}
              scrollEventThrottle={16}
              style={{ width: carouselWidth }}
            >
              {categoryPages.map((page, pageIndex) => (
                <View key={pageIndex} style={[styles.categoriesGrid, { width: carouselWidth }]}>
                  {page.map((category) => (
                    <TouchableOpacity
                      key={category.key}
                      style={[styles.categoryCard, { borderColor: category.colorLight }]}
                      onPress={() => handleCategoryPress(category.key)}
                      activeOpacity={0.7}
                      testID={`quick-cat-${category.key}`}
                    >
                      <View style={[styles.categoryIconWrap, { backgroundColor: category.colorLight }]}>
                        <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                      </View>
                      <Text style={styles.categoryLabel}>{category.label}</Text>
                      <View style={[styles.categoryAccent, { backgroundColor: category.color }]} />
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </ScrollView>

            {categoryPages.length > 1 && (
              <View style={styles.dotsRow}>
                {categoryPages.map((_, index) => (
                  <View key={index} style={[styles.dot, index === currentPage && styles.dotActive]} />
                ))}
              </View>
            )}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.guidedBtn}
                onPress={handleOpenGuided}
                testID="open-guided"
              >
                <ListChecks size={18} color={theme.white} />
                <Text style={styles.guidedBtnText}>Registar o dia</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.fragmentsSection}>
            <View style={styles.timelineHeader}>
              <Text style={styles.sectionTitle}>Fragmentos</Text>
              <View style={styles.timelineBadge}>
                <Text style={styles.timelineBadgeText}>{fragmentCount}</Text>
              </View>
            </View>

            {fragments.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fragmentsRow}>
                {fragments
                  .slice()
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((fragment) => (
                    <View key={fragment.id} style={styles.fragmentCardWrap}>
                      <FragmentCard
                        fragment={fragment}
                        compact
                        onPress={() => router.push({ pathname: "/notebook/fragment/[id]" as any, params: { id: fragment.id, date: selectedDate } })}
                      />
                    </View>
                  ))}
                <TouchableOpacity style={styles.newFragmentBtn} onPress={handleCreateFragment} activeOpacity={0.85}>
                  <Text style={styles.newFragmentPlus}>+</Text>
                  <Text style={styles.newFragmentText}>Novo Fragmento</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <View style={styles.fragmentEmptyCard}>
                <Text style={styles.fragmentEmptyEmoji}>✨</Text>
                <Text style={styles.fragmentEmptyTitle}>Algum momento te marcou hoje?</Text>
                <Text style={styles.fragmentEmptyText}>Cria um fragmento para guardar esse instante.</Text>
                <TouchableOpacity style={styles.fragmentGoldBtn} onPress={handleCreateFragment} activeOpacity={0.85}>
                  <Text style={styles.fragmentGoldBtnText}>+ Criar Fragmento</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <View style={styles.timelineSection}>
            <View style={styles.timelineHeader}>
              <Text style={styles.sectionTitle}>Timeline</Text>
              {timeline.length > 0 && (
                <View style={styles.timelineBadge}>
                  <Text style={styles.timelineBadgeText}>{timeline.length}</Text>
                </View>
              )}
              <TouchableOpacity
                onPress={() => router.push(`/timeline-day/${selectedDate}` as any)}
                style={styles.organizerButton}
              >
                <LayoutGrid size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.timelineList}>
              {baseTimelineRows.map((item) => (
                <View key={item.key} style={styles.timelineRowWrap}>
                  {renderTimelineRow(item)}
                </View>
              ))}
            </View>
          </View>

          {timeline.length > 0 && (
            <TouchableOpacity
              style={[styles.closeDayBtn, notebook.isClosed && styles.closeDayBtnClosed]}
              onPress={handleCloseDay}
              activeOpacity={0.8}
              testID="close-day-btn"
            >
              <BookOpen size={20} color={notebook.isClosed ? theme.success : theme.white} />
              <Text style={[styles.closeDayBtnText, notebook.isClosed && styles.closeDayBtnTextClosed]}>
                {notebook.isClosed ? "Dia fechado ✓" : "Fechar o dia"}
              </Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </ScrollView>

      <QuickRegistrationModal
        visible={showQuickModal}
        category={activeCategory}
        date={selectedDate}
        existingEntry={editingEntry}
        onClose={handleQuickModalClose}
        onSaved={handleQuickSaved}
      />

      <GuidedFlowCarousel
        visible={showGuidedFlow}
        date={selectedDate}
        onClose={() => setShowGuidedFlow(false)}
        onComplete={handleGuidedComplete}
      />

      <SaveToast visible={showSaveToast} />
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
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 16,
  },
  todayBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: theme.cream,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.success,
  },
  todayText: {
    fontSize: 10,
    fontWeight: "700" as const,
    color: theme.warmBrown,
    letterSpacing: 1.5,
  },
  categoriesSection: {
    gap: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: -0.2,
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryCard: {
    width: "31%" as any,
    backgroundColor: theme.white,
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    overflow: "hidden",
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  categoryIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryEmoji: {
    fontSize: 24,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: 0.2,
  },
  categoryAccent: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  guidedBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: theme.deepBrown,
    borderRadius: 16,
    paddingVertical: 16,
  },
  guidedBtnText: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.white,
  },
  timelineSection: {
    gap: 12,
  },
  fragmentsSection: {
    gap: 12,
  },
  timelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  organizerButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: theme.surface,
    marginLeft: "auto" as any,
  },
  timelineBadge: {
    backgroundColor: theme.warmBrown,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  timelineBadgeText: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: theme.white,
  },
  fragmentsRow: {
    gap: 12,
    paddingRight: 4,
  },
  fragmentCardWrap: {
    width: 236,
  },
  newFragmentBtn: {
    width: 150,
    borderRadius: 20,
    backgroundColor: theme.cream,
    borderWidth: 1,
    borderColor: theme.gold,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 6,
  },
  newFragmentPlus: {
    fontSize: 26,
    fontWeight: "700" as const,
    color: theme.gold,
    lineHeight: 28,
  },
  newFragmentText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    textAlign: "center" as const,
  },
  fragmentEmptyCard: {
    backgroundColor: theme.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.goldLight,
    alignItems: "center",
    gap: 8,
  },
  fragmentEmptyEmoji: {
    fontSize: 36,
  },
  fragmentEmptyTitle: {
    fontSize: 16,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    textAlign: "center" as const,
  },
  fragmentEmptyText: {
    fontSize: 13,
    color: theme.taupe,
    textAlign: "center" as const,
    lineHeight: 19,
  },
  fragmentGoldBtn: {
    marginTop: 4,
    backgroundColor: theme.gold,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fragmentGoldBtnText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.white,
  },
  timelineList: {
    overflow: "visible",
  },
  timelineRowWrap: {
    marginBottom: 8,
  },
  timelineListContent: {
    gap: 8,
  },
  dayBlockHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  dayBlockBodyRow: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 2,
  },
  emptyBlockRow: {
    paddingVertical: 14,
    alignItems: "center",
  },
  blockEmoji: {
    fontSize: 18,
  },
  blockLabel: {
    fontSize: 15,
    fontWeight: "800" as const,
  },
  blockHours: {
    fontSize: 11,
    fontWeight: "500" as const,
    color: theme.taupe,
  },
  blockBadge: {
    marginLeft: "auto",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  blockBadgeText: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: theme.white,
  },
  blockEmptyCta: {
    fontSize: 14,
    fontWeight: "600" as const,
    fontStyle: "italic" as const,
    opacity: 0.7,
  },
  suggestionsRow: {
    gap: 8,
    paddingRight: 4,
  },
  suggestionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.74)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  closeDaySuggestion: {
    backgroundColor: "rgba(255,255,255,0.88)",
  },
  suggestionEmoji: {
    fontSize: 14,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: "600" as const,
  },
  swipeActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginRight: 10,
  },
  swipeAction: {
    minWidth: 104,
    borderRadius: 16,
    marginVertical: 4,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
  },
  highlightAction: {
    backgroundColor: theme.gold,
  },
  highlightActionActive: {
    backgroundColor: theme.goldLight,
  },
  marcoAction: {
    backgroundColor: theme.deepBrown,
  },
  marcoActionActive: {
    backgroundColor: theme.goldLight,
    borderWidth: 1,
    borderColor: theme.gold,
  },
  highlightActionTextActive: {
    color: theme.deepBrown,
  },
  deleteAction: {
    backgroundColor: theme.error,
    marginLeft: 10,
  },
  swipeActionText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.white,
  },
  timelineEntryRow: {
    borderRadius: 18,
    paddingVertical: 4,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  timelineLeft: {
    width: 64,
    alignItems: "center",
    gap: 4,
    paddingTop: 8,
  },
  timelineTime: {
    fontSize: 10,
    fontWeight: "700" as const,
    color: theme.taupe,
    fontVariant: ["tabular-nums"],
  },
  timelineTimePlaceholder: {
    height: 12,
  },
  timelineNode: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.85)",
    zIndex: 1,
  },
  timelineNodeEmoji: {
    fontSize: 11,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.88)",
    borderRadius: 14,
    padding: 12,
    marginLeft: 8,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.56)",
    gap: 4,
  },
  timelineCardMarco: {
    borderColor: theme.gold,
    backgroundColor: "#FFF9ED",
  },
  timelineCardActive: {
    shadowColor: theme.deepBrown,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
  },
  timelineCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  timelineTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    flex: 1,
  },
  timelineSubtitle: {
    fontSize: 12,
    color: theme.taupe,
    lineHeight: 17,
  },
  timelineMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 2,
  },
  timelineDragHint: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  timelineCatTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timelineCatTagText: {
    fontSize: 10,
    fontWeight: "700" as const,
    letterSpacing: 0.3,
  },
  marcoBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: theme.goldLight,
    borderWidth: 1,
    borderColor: theme.gold,
  },
  marcoBadgeText: {
    fontSize: 9,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    letterSpacing: 0.2,
  },
  closeDayBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: theme.deepBrown,
    borderRadius: 18,
    paddingVertical: 18,
    marginTop: 4,
  },
  closeDayBtnClosed: {
    backgroundColor: theme.successLight,
    borderWidth: 1,
    borderColor: theme.success,
  },
  closeDayBtnText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.white,
  },
  closeDayBtnTextClosed: {
    color: theme.success,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.sand,
  },
  dotActive: {
    width: 18,
    backgroundColor: theme.warmBrown,
  },
  firstTimeBadge: {
    backgroundColor: "#FFF3D4",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2D4B0",
  },
  firstTimeBadgeText: {
    fontSize: 9,
    fontWeight: "700" as const,
    color: "#D4A04A",
    letterSpacing: 0.3,
  },
});
