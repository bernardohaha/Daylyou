import React, { useCallback, useState, useEffect, useRef, useMemo } from "react";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { BookOpen, ListChecks, Star, ChevronDown } from "lucide-react-native";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { getTodayKey, isToday } from "@/utils/date";
import {
  QUICK_CATEGORIES,
  EXTRA_CATEGORIES,
  CATEGORY_COLOR_MAP,
  DAY_BLOCK_CONFIG,
  BLOCK_SUGGESTIONS,
  CONVERSATIONAL_LABELS,
} from "@/constants/notebook";
import { TimelineCategory, TimelineEntry } from "@/types/notebook";
import MiniWeekCalendar from "@/components/MiniWeekCalendar";
import QuickRegistrationModal from "@/components/QuickRegistrationModal";
import GuidedFlowCarousel from "@/components/GuidedFlowCarousel";

type BlockKey = "morning" | "afternoon" | "night";

const BLOCK_ORDER: BlockKey[] = ["morning", "afternoon", "night"];

function getEntryDayPart(entry: TimelineEntry): BlockKey {
  if (entry.dayPart) return entry.dayPart;
  if (entry.time && entry.time.includes(":")) {
    const h = parseInt(entry.time.split(":")[0], 10);
    if (!isNaN(h)) {
      if (h >= 5 && h < 13) return "morning";
      if (h >= 13 && h < 21) return "afternoon";
      return "night";
    }
  }
  return "afternoon";
}

function formatTimeDisplay(entry: TimelineEntry): string {
  if (!entry.time || entry.time.length === 0) return "";
  const startH = entry.time.split(":")[0];
  const startM = entry.time.split(":")[1];
  const start = `${startH}h${startM && startM !== "00" ? startM : ""}`;
  if (entry.endTime) {
    const endH = entry.endTime.split(":")[0];
    const endM = entry.endTime.split(":")[1];
    const end = `${endH}h${endM && endM !== "00" ? endM : ""}`;
    return `${start} → ${end}`;
  }
  return start;
}

function getConversationalTitle(entry: TimelineEntry): string {
  const conv = CONVERSATIONAL_LABELS[entry.category];
  if (!conv) return entry.title;
  return conv.timelinePrefix(entry.title, entry.subtitle);
}

export default function RegistoTabScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getOrCreateNotebook, toggleHighlight } = useNotebooks();
  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const notebook = getOrCreateNotebook(selectedDate);

  const [activeCategory, setActiveCategory] = useState<TimelineCategory | null>(null);
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [showGuidedFlow, setShowGuidedFlow] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null);
  const [showExtraCats, setShowExtraCats] = useState(false);
  const extraCatsAnim = useRef(new Animated.Value(0)).current;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const timelineAnimations = useRef<Record<string, Animated.Value>>({});

  const timeline = useMemo(() => notebook.timeline ?? [], [notebook.timeline]);

  const blockEntries = useMemo(() => {
    const blocks: Record<BlockKey, TimelineEntry[]> = {
      morning: [],
      afternoon: [],
      night: [],
    };
    timeline.forEach((entry) => {
      const part = getEntryDayPart(entry);
      blocks[part].push(entry);
    });
    Object.keys(blocks).forEach((key) => {
      const k = key as BlockKey;
      blocks[k].sort((a, b) => {
        if (!a.time && !b.time) return 0;
        if (!a.time) return -1;
        if (!b.time) return 1;
        return a.time.localeCompare(b.time);
      });
    });
    return blocks;
  }, [timeline]);

  console.log("[RegistoTab] Rendering for", selectedDate, "timeline:", timeline.length);

  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [selectedDate, fadeAnim]);

  const handleSelectDate = useCallback((dateKey: string) => {
    console.log("[RegistoTab] Selected date", dateKey);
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
    console.log("[RegistoTab] Quick entry saved:", entry.category, entry.title);
    if (!timelineAnimations.current[entry.id]) {
      timelineAnimations.current[entry.id] = new Animated.Value(0);
    }
    Animated.spring(timelineAnimations.current[entry.id], {
      toValue: 1,
      useNativeDriver: true,
      tension: 60,
      friction: 8,
    }).start();
  }, []);

  const handleGuidedComplete = useCallback((entries: TimelineEntry[]) => {
    console.log("[RegistoTab] Guided flow complete:", entries.length, "entries");
    entries.forEach((e) => {
      if (!timelineAnimations.current[e.id]) {
        timelineAnimations.current[e.id] = new Animated.Value(0);
      }
      Animated.spring(timelineAnimations.current[e.id], {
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
  }, [selectedDate, router]);

  const handleEntryPress = useCallback((entry: TimelineEntry) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveCategory(entry.category);
    setEditingEntry(entry);
    setShowQuickModal(true);
  }, []);

  const handleToggleHighlight = useCallback((entryId: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const success = toggleHighlight(selectedDate, entryId);
    if (!success) {
      Alert.alert(
        "Limite atingido",
        "Já tens 3 momentos destacados hoje. Remove um para adicionar outro.",
        [{ text: "OK" }]
      );
    }
  }, [selectedDate, toggleHighlight]);

  const handleSuggestionPress = useCallback((cat: TimelineCategory) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveCategory(cat);
    setEditingEntry(null);
    setShowQuickModal(true);
  }, []);

  const getTimelineAnim = (id: string): Animated.Value => {
    if (!timelineAnimations.current[id]) {
      timelineAnimations.current[id] = new Animated.Value(1);
    }
    return timelineAnimations.current[id];
  };

  const handleToggleExtraCats = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const toValue = showExtraCats ? 0 : 1;
    setShowExtraCats(!showExtraCats);
    Animated.spring(extraCatsAnim, { toValue, useNativeDriver: false, tension: 65, friction: 12 }).start();
  }, [showExtraCats, extraCatsAnim]);

  const isSuggestionFilled = useCallback((matchCategory: string, blockKey: BlockKey): boolean => {
    return blockEntries[blockKey].some((e) => e.category === matchCategory);
  }, [blockEntries]);

  const ALL_CATEGORIES = useMemo(() => [...QUICK_CATEGORIES, ...EXTRA_CATEGORIES], []);

  const renderTimelineCard = (entry: TimelineEntry) => {
    const catColors = CATEGORY_COLOR_MAP[entry.category];
    const anim = getTimelineAnim(entry.id);
    const timeStr = formatTimeDisplay(entry);
    const convTitle = getConversationalTitle(entry);
    const isHighlighted = entry.isHighlight || false;

    return (
      <Animated.View
        key={entry.id}
        style={[
          styles.timelineItem,
          {
            opacity: anim,
            transform: [{
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-16, 0],
              }),
            }],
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
            isHighlighted && { borderColor: catColors?.color ?? theme.warmBrown, borderWidth: 1.5 },
          ]}
          onPress={() => handleEntryPress(entry)}
          activeOpacity={0.7}
          testID={`timeline-entry-${entry.id}`}
        >
          <View style={styles.timelineCardHeader}>
            <View style={styles.timelineTitleRow}>
              <Text style={styles.timelineTitle} numberOfLines={2}>{convTitle}</Text>
              {entry.isFirstTime && (
                <View style={styles.firstTimeBadge}>
                  <Text style={styles.firstTimeBadgeText}>✨ Novo</Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              style={styles.highlightBtn}
              onPress={() => handleToggleHighlight(entry.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Star
                size={16}
                color={isHighlighted ? "#D4A04A" : theme.sandDark}
                fill={isHighlighted ? "#D4A04A" : "transparent"}
              />
            </TouchableOpacity>
          </View>
          {entry.subtitle && (
            <Text style={styles.timelineSubtitle} numberOfLines={1}>{entry.subtitle}</Text>
          )}
          <View style={[styles.timelineCatTag, { backgroundColor: catColors?.colorLight ?? theme.cream }]}>
            <Text style={[styles.timelineCatTagText, { color: catColors?.color ?? theme.warmBrown }]}>
              {ALL_CATEGORIES.find((c) => c.key === entry.category)?.label ?? entry.category}
            </Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderBlock = (blockKey: BlockKey) => {
    const config = DAY_BLOCK_CONFIG[blockKey];
    const entries = blockEntries[blockKey];
    const suggestions = BLOCK_SUGGESTIONS[blockKey];
    const isEmpty = entries.length === 0;

    const visibleSuggestions = suggestions.filter(
      (s) => !isSuggestionFilled(s.matchCategory, blockKey)
    );

    return (
      <View key={blockKey} style={[styles.dayBlock, { backgroundColor: config.bg }]}>
        <View style={styles.blockHeader}>
          <Text style={styles.blockEmoji}>{config.emoji}</Text>
          <Text style={[styles.blockLabel, { color: config.accent }]}>{config.label}</Text>
          <Text style={styles.blockHours}>
            {config.hours[0]}h – {config.hours[1]}h
          </Text>
          {entries.length > 0 && (
            <View style={[styles.blockBadge, { backgroundColor: config.accent }]}>
              <Text style={styles.blockBadgeText}>{entries.length}</Text>
            </View>
          )}
        </View>

        {isEmpty && (
          <View style={styles.blockEmptyContainer}>
            <Text style={[styles.blockEmptyCta, { color: config.accent }]}>{config.emptyCta}</Text>
          </View>
        )}

        {visibleSuggestions.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsRow}
          >
            {visibleSuggestions.map((s, idx) => (
              <TouchableOpacity
                key={`${blockKey}-${idx}`}
                style={[styles.suggestionChip, { borderColor: config.bgDark }]}
                onPress={() => handleSuggestionPress(s.category)}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionEmoji}>{s.emoji}</Text>
                <Text style={[styles.suggestionText, { color: config.accent }]}>{s.text}</Text>
              </TouchableOpacity>
            ))}
            {blockKey === "night" && !notebook.isClosed && (
              <TouchableOpacity
                style={[styles.suggestionChip, styles.closeDaySuggestion, { borderColor: config.bgDark }]}
                onPress={handleCloseDay}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionEmoji}>✨</Text>
                <Text style={[styles.suggestionText, { color: config.accent }]}>Fechar o dia</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        )}

        {entries.length > 0 && (
          <View style={styles.blockEntries}>
            <View style={[styles.blockTimeline, { backgroundColor: config.bgDark }]} />
            {entries.map((entry) => renderTimelineCard(entry))}
          </View>
        )}
      </View>
    );
  };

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
            <View style={styles.categoriesGrid}>
              {QUICK_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.key}
                  style={[styles.categoryCard, { borderColor: cat.colorLight }]}
                  onPress={() => handleCategoryPress(cat.key)}
                  activeOpacity={0.7}
                  testID={`quick-cat-${cat.key}`}
                >
                  <View style={[styles.categoryIconWrap, { backgroundColor: cat.colorLight }]}>
                    <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                  </View>
                  <Text style={styles.categoryLabel}>{cat.label}</Text>
                  <View style={[styles.categoryAccent, { backgroundColor: cat.color }]} />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.moreBtn}
              onPress={handleToggleExtraCats}
              activeOpacity={0.7}
              testID="toggle-extra-cats"
            >
              <Animated.View style={{
                transform: [{ rotate: extraCatsAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }],
              }}>
                <ChevronDown size={16} color={theme.warmBrown} />
              </Animated.View>
              <Text style={styles.moreBtnText}>{showExtraCats ? "Menos categorias" : "+ Mais categorias"}</Text>
            </TouchableOpacity>

            <Animated.View style={[
              styles.extraCatsWrap,
              {
                maxHeight: extraCatsAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 200] }),
                opacity: extraCatsAnim,
              },
            ]}>
              <View style={styles.categoriesGrid}>
                {EXTRA_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.key}
                    style={[styles.categoryCard, { borderColor: cat.colorLight }]}
                    onPress={() => handleCategoryPress(cat.key)}
                    activeOpacity={0.7}
                    testID={`quick-cat-${cat.key}`}
                  >
                    <View style={[styles.categoryIconWrap, { backgroundColor: cat.colorLight }]}>
                      <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                    </View>
                    <Text style={styles.categoryLabel}>{cat.label}</Text>
                    <View style={[styles.categoryAccent, { backgroundColor: cat.color }]} />
                  </TouchableOpacity>
                ))}
              </View>
            </Animated.View>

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

          <View style={styles.timelineSection}>
            <View style={styles.timelineHeader}>
              <Text style={styles.sectionTitle}>Timeline</Text>
              {timeline.length > 0 && (
                <View style={styles.timelineBadge}>
                  <Text style={styles.timelineBadgeText}>{timeline.length}</Text>
                </View>
              )}
            </View>

            {BLOCK_ORDER.map((blockKey) => renderBlock(blockKey))}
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
  timelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  dayBlock: {
    borderRadius: 20,
    padding: 16,
    gap: 12,
    overflow: "hidden",
  },
  blockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  blockEmptyContainer: {
    alignItems: "center",
    paddingVertical: 12,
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
    backgroundColor: "rgba(255,255,255,0.7)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  closeDaySuggestion: {
    backgroundColor: "rgba(255,255,255,0.85)",
  },
  suggestionEmoji: {
    fontSize: 14,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: "600" as const,
  },
  blockEntries: {
    position: "relative",
    paddingLeft: 4,
  },
  blockTimeline: {
    position: "absolute",
    left: 56,
    top: 0,
    bottom: 0,
    width: 2,
    borderRadius: 1,
    opacity: 0.5,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 10,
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
    borderColor: "rgba(255,255,255,0.8)",
    zIndex: 1,
  },
  timelineNodeEmoji: {
    fontSize: 11,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 14,
    padding: 12,
    marginLeft: 8,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
    gap: 4,
  },
  timelineCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  highlightBtn: {
    padding: 2,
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
  timelineCatTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 2,
  },
  timelineCatTagText: {
    fontSize: 10,
    fontWeight: "700" as const,
    letterSpacing: 0.3,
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
  moreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
  },
  moreBtnText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.warmBrown,
  },
  extraCatsWrap: {
    overflow: "hidden",
  },
  timelineTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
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
