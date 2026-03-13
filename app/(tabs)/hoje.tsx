import React, { useCallback, useState, useEffect, useRef } from "react";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Star, Feather } from "lucide-react-native";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { getTodayKey, isToday } from "@/utils/date";
import { NOTEBOOK_PAGES } from "@/constants/notebook";
import MiniWeekCalendar from "@/components/MiniWeekCalendar";
import RatingStars from "@/components/RatingStars";
import PageCard from "@/components/PageCard";

export default function TodayTabScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getOrCreateNotebook, updateDayCover } = useNotebooks();
  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const notebook = getOrCreateNotebook(selectedDate);

  const [summary, setSummary] = useState(notebook.summary);
  const [tagInput, setTagInput] = useState("");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  console.log("[TodayTabScreen] Rendering notebook for", selectedDate);

  useEffect(() => {
    setSummary(notebook.summary);
  }, [notebook.summary, selectedDate]);

  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [selectedDate, fadeAnim]);

  const completedHabits = notebook.habits.filter((h) => h.completed).length;
  const totalEntries =
    notebook.mood.emotions.length +
    completedHabits +
    notebook.multimedia.length +
    notebook.novidades.length +
    notebook.social.length;

  const ratingColors = ["", theme.rating1, theme.rating2, theme.rating3, theme.rating4, theme.rating5];

  const handleSelectDate = useCallback((dateKey: string) => {
    console.log("[TodayTabScreen] Selected date", dateKey);
    setSelectedDate(dateKey);
  }, []);

  const handleRating = useCallback(
    (rating: number) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      updateDayCover(selectedDate, { dayRating: rating });
    },
    [selectedDate, updateDayCover]
  );

  const handleSaveSummary = useCallback(() => {
    updateDayCover(selectedDate, { summary });
  }, [selectedDate, summary, updateDayCover]);

  const handleAddTag = useCallback(() => {
    if (tagInput.trim()) {
      const newTags = [...notebook.tags, tagInput.trim()];
      updateDayCover(selectedDate, { tags: newTags });
      setTagInput("");
    }
  }, [selectedDate, notebook.tags, tagInput, updateDayCover]);

  const handleRemoveTag = useCallback(
    (index: number) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const newTags = notebook.tags.filter((_, i) => i !== index);
      updateDayCover(selectedDate, { tags: newTags });
    },
    [selectedDate, notebook.tags, updateDayCover]
  );

  const navigateToPage = useCallback(
    (pageKey: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({ pathname: `/notebook/${pageKey}/[date]` as any, params: { date: selectedDate } });
    },
    [selectedDate, router]
  );

  const getPageDetail = useCallback(
    (key: string): string | undefined => {
      switch (key) {
        case "mood":
          return notebook.mood.emotions.length > 0
            ? notebook.mood.emotions.slice(0, 3).join(", ")
            : undefined;
        case "habits": {
          const done = notebook.habits.filter((h) => h.completed).length;
          return done > 0 ? `${done}/${notebook.habits.length} completados` : undefined;
        }
        case "multimedia":
          return notebook.multimedia.length > 0
            ? `${notebook.multimedia.length} registos`
            : undefined;
        case "novidades":
          return notebook.novidades.length > 0
            ? `${notebook.novidades.length} novidades`
            : undefined;
        case "social":
          return notebook.social.length > 0
            ? `${notebook.social.length} momentos`
            : undefined;
        default:
          return undefined;
      }
    },
    [notebook]
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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
            <View style={styles.headerRow}>
              {isToday(selectedDate) && (
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>HOJE</Text>
                </View>
              )}

              <View style={styles.ratingRow}>
                <RatingStars rating={notebook.dayRating} onRate={handleRating} size={24} />
                {notebook.dayRating > 0 && (
                  <View style={[styles.ratingChip, { backgroundColor: ratingColors[notebook.dayRating] + "18" }]}>
                    <Star size={11} color={ratingColors[notebook.dayRating]} fill={ratingColors[notebook.dayRating]} />
                    <Text style={[styles.ratingChipText, { color: ratingColors[notebook.dayRating] }]}>
                      {notebook.dayRating}/5
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.statsBar}>
                <View style={styles.statChip}>
                  <Text style={styles.statNum}>{totalEntries}</Text>
                  <Text style={styles.statLabel}>entradas</Text>
                </View>
                <View style={styles.statDot} />
                <View style={styles.statChip}>
                  <Text style={styles.statNum}>{notebook.mood.emotions.length}</Text>
                  <Text style={styles.statLabel}>emoções</Text>
                </View>
                <View style={styles.statDot} />
                <View style={styles.statChip}>
                  <Text style={styles.statNum}>{completedHabits}</Text>
                  <Text style={styles.statLabel}>hábitos</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionTitleRow}>
                <Feather size={14} color={theme.warmBrown} />
                <Text style={styles.sectionTitle}>Resumo do dia</Text>
              </View>
              <TextInput
                style={styles.summaryInput}
                value={summary}
                onChangeText={setSummary}
                onBlur={handleSaveSummary}
                placeholder="Como foi o teu dia..."
                placeholderTextColor={theme.taupeLight}
                multiline
                textAlignVertical="top"
                testID="summary-input"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tags</Text>
              <View style={styles.tagsContainer}>
                {notebook.tags.map((tag, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.tag}
                    onPress={() => handleRemoveTag(i)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.tagText}>{tag}</Text>
                    <Text style={styles.tagRemove}>×</Text>
                  </TouchableOpacity>
                ))}
                <TextInput
                  style={styles.tagInput}
                  value={tagInput}
                  onChangeText={setTagInput}
                  onSubmitEditing={handleAddTag}
                  placeholder="+ adicionar tag"
                  placeholderTextColor={theme.taupeLight}
                  returnKeyType="done"
                  testID="tag-input"
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Páginas</Text>
              <View style={styles.pagesContainer}>
                {NOTEBOOK_PAGES.map((page) => (
                  <PageCard
                    key={page.key}
                    icon={page.icon}
                    label={page.label}
                    description={page.description}
                    detail={getPageDetail(page.key)}
                    onPress={() => navigateToPage(page.key)}
                  />
                ))}
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  flex: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 16,
  },
  headerRow: {
    gap: 14,
    backgroundColor: theme.marbleLight,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  liveBadge: {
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
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.success,
  },
  liveText: {
    fontSize: 10,
    fontWeight: "700" as const,
    color: theme.warmBrown,
    letterSpacing: 1.5,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ratingChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  ratingChipText: {
    fontSize: 12,
    fontWeight: "700" as const,
  },
  statsBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.cream,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  statChip: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statNum: {
    fontSize: 18,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  statLabel: {
    fontSize: 10,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    fontWeight: "500" as const,
  },
  statDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: theme.sandDark,
  },
  section: {
    gap: 12,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: -0.2,
  },
  summaryInput: {
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    color: theme.deepBrown,
    minHeight: 80,
    borderWidth: 1,
    borderColor: theme.sand,
    lineHeight: 22,
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.warmBrown,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    gap: 4,
  },
  tagText: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: theme.white,
  },
  tagRemove: {
    fontSize: 16,
    color: "rgba(255,255,255,0.6)",
    marginLeft: 2,
  },
  tagInput: {
    fontSize: 13,
    color: theme.deepBrown,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minWidth: 120,
  },
  pagesContainer: {
    gap: 10,
  },
});
