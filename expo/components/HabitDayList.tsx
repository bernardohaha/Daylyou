import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Check, ChevronRight, Flame } from "lucide-react-native";
import { useRouter } from "expo-router";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import type { HabitEntry } from "@/types/notebook";
import {
  formatHabitDetailSummary,
  habitHasDetailTemplate,
  resolveHabitDetailConfig,
} from "@/utils/habitDetail";
import HabitDetailInput from "@/components/HabitDetailInput";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Props = {
  date: string;
  /** Estilo mais compacto (ex.: tab Registo) */
  compact?: boolean;
  showLinkToNotebook?: boolean;
  /** Esconder título «Hábitos» (ex.: ecrã notebook/habits com cabeçalho próprio) */
  hideSectionHeader?: boolean;
};

function HabitRow({
  habit,
  streak,
  compact,
  expanded,
  detailConfig,
  onRowPress,
  onSaveDetail,
  onDismissDetail,
}: {
  habit: HabitEntry;
  streak: number;
  compact: boolean;
  expanded: boolean;
  detailConfig: ReturnType<typeof resolveHabitDetailConfig>;
  onRowPress: () => void;
  onSaveDetail: (v: HabitEntry["detailValue"]) => void;
  onDismissDetail: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const checkAnim = useRef(new Animated.Value(habit.completed ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(checkAnim, { toValue: habit.completed ? 1 : 0, useNativeDriver: true }).start();
  }, [habit.completed, checkAnim]);

  const summary =
    habit.completed && detailConfig
      ? formatHabitDetailSummary(detailConfig, habit.detailValue)
      : undefined;

  const presumed =
    detailConfig?.type === "active-list"
      ? (detailConfig.options ?? []).filter((o) => o.trim() && !(detailConfig.archived ?? []).includes(o.trim()))[0] ??
        (detailConfig.options ?? [])[0] ??
        ""
      : "";

  const handlePress = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }),
    ]).start();
    onRowPress();
  }, [onRowPress, scaleAnim]);

  const showPanel = expanded && detailConfig && habitHasDetailTemplate(detailConfig);

  return (
    <Animated.View style={[styles.habitOuter, { transform: [{ scale: scaleAnim }] }]}>
      <View
        style={[
          styles.habitBlock,
          compact && styles.habitBlockCompact,
          habit.completed && styles.habitBlockCompleted,
          showPanel && styles.habitBlockOpen,
        ]}
      >
        <TouchableOpacity
          style={[styles.habitCardInner, compact && styles.habitCardInnerCompact]}
          onPress={handlePress}
          activeOpacity={1}
          testID={`habit-${habit.name}`}
        >
          <Text style={styles.habitIcon}>{habit.icon}</Text>
          <View style={styles.habitInfo}>
            <Text style={[styles.habitName, habit.completed && styles.habitNameCompleted]}>{habit.name}</Text>
            {summary ? (
              <View style={styles.detailPillRow}>
                <Text style={styles.detailPillText} numberOfLines={2}>
                  {summary}
                </Text>
              </View>
            ) : null}
            {!summary && streak > 0 ? (
              <View style={styles.streakRow}>
                <Flame size={12} color={streak >= 7 ? "#D4A04A" : theme.taupe} />
                <Text style={[styles.streakText, streak >= 7 && styles.streakTextHot]}>
                  {streak} dia{streak > 1 ? "s" : ""}
                </Text>
              </View>
            ) : null}
          </View>
          <Animated.View
            style={[
              styles.checkCircle,
              habit.completed && styles.checkCircleCompleted,
              { transform: [{ scale: checkAnim }] },
            ]}
          >
            {habit.completed ? <Check size={14} color={theme.white} strokeWidth={3} /> : null}
          </Animated.View>
        </TouchableOpacity>

        {showPanel && detailConfig ? (
          <View style={styles.detailPanelPad}>
            <HabitDetailInput
              config={detailConfig}
              activeListPresumed={presumed}
              initialValue={habit.detailValue}
              onSave={onSaveDetail}
              onDismiss={onDismissDetail}
            />
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

export default function HabitDayList({
  date,
  compact = false,
  showLinkToNotebook = false,
  hideSectionHeader = false,
}: Props) {
  const router = useRouter();
  const { getOrCreateNotebook, toggleHabit, setHabitDetailValue, customHabits, getHabitStreak } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setExpandedId(null);
  }, [date]);

  const handleRowPress = useCallback(
    (habit: HabitEntry) => {
      const cfg = resolveHabitDetailConfig(habit.id, customHabits);
      const hasT = habitHasDetailTemplate(cfg);

      if (habit.completed && expandedId === habit.id) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId(null);
        return;
      }
      if (habit.completed && expandedId !== habit.id) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId(null);
        toggleHabit(date, habit.id);
        return;
      }

      toggleHabit(date, habit.id);
      if (hasT) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId(habit.id);
      }
    },
    [customHabits, date, expandedId, toggleHabit]
  );

  const saveDetail = useCallback(
    (habitId: string, value: HabitEntry["detailValue"]) => {
      setHabitDetailValue(date, habitId, value);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setExpandedId(null);
    },
    [date, setHabitDetailValue]
  );

  const dismissDetail = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(null);
  }, []);

  if (nb.habits.length === 0) return null;

  return (
    <View style={styles.section}>
      {!hideSectionHeader ? (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Hábitos</Text>
          {showLinkToNotebook ? (
            <TouchableOpacity
              style={styles.linkNotebook}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push({ pathname: "/notebook/habits/[date]" as any, params: { date } });
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.linkNotebookText}>Gerir</Text>
              <ChevronRight size={16} color={theme.warmBrown} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      <View style={styles.grid}>
        {nb.habits.map((habit) => (
          <HabitRow
            key={habit.id}
            habit={habit}
            streak={getHabitStreak(habit.id)}
            compact={compact}
            expanded={expandedId === habit.id}
            detailConfig={resolveHabitDetailConfig(habit.id, customHabits)}
            onRowPress={() => handleRowPress(habit)}
            onSaveDetail={(v) => saveDetail(habit.id, v)}
            onDismissDetail={dismissDetail}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: -0.2,
  },
  linkNotebook: { flexDirection: "row", alignItems: "center", gap: 2 },
  linkNotebookText: { fontSize: 13, fontWeight: "700" as const, color: theme.warmBrown },
  grid: { gap: 10 },
  habitOuter: { overflow: "hidden" },
  habitBlock: {
    backgroundColor: theme.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: theme.sand,
    overflow: "hidden",
  },
  habitBlockCompact: { borderRadius: 14 },
  habitBlockCompleted: {
    backgroundColor: theme.successLight,
    borderColor: theme.success,
  },
  habitBlockOpen: {
    borderColor: theme.warmBrown,
  },
  habitCardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 14,
  },
  habitCardInnerCompact: {
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  detailPanelPad: {
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  habitIcon: { fontSize: 24 },
  habitInfo: { flex: 1 },
  habitName: { fontSize: 15, fontWeight: "600" as const, color: theme.deepBrown },
  habitNameCompleted: { color: theme.success },
  detailPillRow: {
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.sand,
    maxWidth: "100%",
  },
  detailPillText: { fontSize: 11, fontWeight: "600" as const, color: theme.warmBrown, lineHeight: 15 },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  streakText: { fontSize: 11, fontWeight: "600" as const, color: theme.taupe },
  streakTextHot: { color: "#D4A04A" },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.sandDark,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleCompleted: {
    backgroundColor: theme.success,
    borderColor: theme.success,
  },
});

