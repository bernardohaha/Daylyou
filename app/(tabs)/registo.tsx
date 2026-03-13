import React, { useCallback, useState, useEffect, useRef, useMemo } from "react";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { BookOpen, ListChecks } from "lucide-react-native";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { getTodayKey, isToday } from "@/utils/date";
import { QUICK_CATEGORIES, CATEGORY_COLOR_MAP } from "@/constants/notebook";
import { TimelineCategory, TimelineEntry } from "@/types/notebook";
import MiniWeekCalendar from "@/components/MiniWeekCalendar";
import QuickRegistrationModal from "@/components/QuickRegistrationModal";
import GuidedFlowCarousel from "@/components/GuidedFlowCarousel";

export default function RegistoTabScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getOrCreateNotebook } = useNotebooks();
  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const notebook = getOrCreateNotebook(selectedDate);

  const [activeCategory, setActiveCategory] = useState<TimelineCategory | null>(null);
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [showGuidedFlow, setShowGuidedFlow] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const timelineAnimations = useRef<Record<string, Animated.Value>>({});

  const timeline = useMemo(() => notebook.timeline ?? [], [notebook.timeline]);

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
    setShowQuickModal(true);
  }, []);

  const handleOpenGuided = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowGuidedFlow(true);
  }, []);

  const handleQuickModalClose = useCallback(() => {
    setShowQuickModal(false);
    setActiveCategory(null);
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

  const getTimelineAnim = (id: string): Animated.Value => {
    if (!timelineAnimations.current[id]) {
      timelineAnimations.current[id] = new Animated.Value(1);
    }
    return timelineAnimations.current[id];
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

            {timeline.length === 0 ? (
              <View style={styles.emptyTimeline}>
                <Text style={styles.emptyTimelineEmoji}>📝</Text>
                <Text style={styles.emptyTimelineText}>A tua timeline está vazia</Text>
                <Text style={styles.emptyTimelineHint}>Começa a registar momentos do teu dia</Text>
              </View>
            ) : (
              <View style={styles.timelineList}>
                <View style={styles.timelineLine} />
                {timeline.map((entry) => {
                  const catColors = CATEGORY_COLOR_MAP[entry.category];
                  const anim = getTimelineAnim(entry.id);
                  const isKeyMoment = entry.isKeyMoment || (notebook.keyMoments ?? []).includes(entry.id);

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
                              outputRange: [-20, 0],
                            }),
                          }],
                        },
                      ]}
                    >
                      <View style={styles.timelineLeft}>
                        <Text style={styles.timelineTime}>{entry.time}</Text>
                        <View style={[styles.timelineNode, { backgroundColor: catColors?.color ?? theme.warmBrown }]}>
                          <Text style={styles.timelineNodeEmoji}>{entry.emoji ?? catColors?.emoji ?? "•"}</Text>
                        </View>
                      </View>
                      <View style={[
                        styles.timelineCard,
                        { borderLeftColor: catColors?.color ?? theme.warmBrown },
                        isKeyMoment && styles.timelineCardKey,
                      ]}>
                        <Text style={styles.timelineTitle}>{entry.title}</Text>
                        {entry.subtitle && (
                          <Text style={styles.timelineSubtitle}>{entry.subtitle}</Text>
                        )}
                        <View style={[styles.timelineCatTag, { backgroundColor: catColors?.colorLight ?? theme.cream }]}>
                          <Text style={[styles.timelineCatTagText, { color: catColors?.color ?? theme.warmBrown }]}>
                            {QUICK_CATEGORIES.find((c) => c.key === entry.category)?.label ?? entry.category}
                          </Text>
                        </View>
                      </View>
                    </Animated.View>
                  );
                })}
              </View>
            )}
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
    gap: 14,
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
  emptyTimeline: {
    alignItems: "center",
    backgroundColor: theme.marbleLight,
    borderRadius: 20,
    paddingVertical: 36,
    borderWidth: 1,
    borderColor: theme.sand,
    borderStyle: "dashed",
    gap: 6,
  },
  emptyTimelineEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  emptyTimelineText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  emptyTimelineHint: {
    fontSize: 13,
    color: theme.taupe,
  },
  timelineList: {
    position: "relative",
    paddingLeft: 8,
  },
  timelineLine: {
    position: "absolute",
    left: 64,
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: theme.sand,
    borderRadius: 1,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 12,
    alignItems: "flex-start",
  },
  timelineLeft: {
    width: 72,
    alignItems: "center",
    gap: 4,
    paddingTop: 8,
  },
  timelineTime: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: theme.taupe,
    fontVariant: ["tabular-nums"],
  },
  timelineNode: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: theme.marble,
    zIndex: 1,
  },
  timelineNodeEmoji: {
    fontSize: 12,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    marginLeft: 8,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 4,
  },
  timelineCardKey: {
    borderWidth: 1.5,
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.deepBrown,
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
});
