import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { ArrowLeft, Star, Feather } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { formatCompactTime } from "@/utils/entries";
import { parseDateKey, isToday } from "@/utils/date";
import { CATEGORY_COLOR_MAP, DAY_TAGS_PREDEFINED, NOTEBOOK_PAGES } from "@/constants/notebook";
import RatingStars from "@/components/RatingStars";
import PageCard from "@/components/PageCard";
import FragmentCard from "@/components/FragmentCard";

export default function NotebookCoverScreen() {
  const { date, entryId } = useLocalSearchParams<{ date: string; entryId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getOrCreateNotebook, updateDayCover } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const [summary, setSummary] = useState(nb.summary);
  const [tagInput, setTagInput] = useState("");
  const coverEmoji = DAY_TAGS_PREDEFINED.find((tag) => tag.label === nb.dayTags?.[0])?.emoji
    ?? nb.timeline.find((entry) => entry.isHighlight)?.emoji
    ?? "📖";
  const highlightEntries = nb.timeline.filter((entry) => entry.isHighlight).slice(0, 3);
  const selectedMarcoEntry = useMemo(
    () => nb.timeline.find((entry) => entry.id === entryId),
    [entryId, nb.timeline]
  );

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    setSummary(nb.summary);
  }, [nb.summary]);

  const handleRating = useCallback(
    (rating: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      updateDayCover(date, { dayRating: rating });
    },
    [date, updateDayCover]
  );

  const handleSaveSummary = useCallback(() => {
    updateDayCover(date, { summary });
  }, [date, summary, updateDayCover]);

  const handleAddTag = useCallback(() => {
    if (tagInput.trim()) {
      const newTags = [...nb.tags, tagInput.trim()];
      updateDayCover(date, { tags: newTags });
      setTagInput("");
    }
  }, [date, nb.tags, tagInput, updateDayCover]);

  const handleRemoveTag = useCallback(
    (index: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const newTags = nb.tags.filter((_, i) => i !== index);
      updateDayCover(date, { tags: newTags });
    },
    [date, nb.tags, updateDayCover]
  );

  const navigateToPage = useCallback(
    (pageKey: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({ pathname: `/notebook/${pageKey}/[date]` as any, params: { date } });
    },
    [date, router]
  );

  const getPageDetail = useCallback(
    (key: string): string | undefined => {
      switch (key) {
        case "mood":
          return nb.mood.emotions.length > 0
            ? nb.mood.emotions.slice(0, 3).join(", ")
            : undefined;
        case "habits": {
          const done = nb.habits.filter((h) => h.completed).length;
          return done > 0 ? `${done}/${nb.habits.length} completados` : undefined;
        }
        case "multimedia":
          return nb.multimedia.length > 0
            ? `${nb.multimedia.length} registos`
            : undefined;
        case "novidades":
          return nb.novidades.length > 0
            ? `${nb.novidades.length} novidades`
            : undefined;
        case "social":
          return nb.social.length > 0
            ? `${nb.social.length} momentos`
            : undefined;
        case "sports":
          return nb.timeline.filter((entry) => entry.category === "sports").length > 0
            ? `${nb.timeline.filter((entry) => entry.category === "sports").length} registos`
            : undefined;
        case "news":
          return nb.timeline.filter((entry) => entry.category === "news").length > 0
            ? `${nb.timeline.filter((entry) => entry.category === "news").length} registos`
            : undefined;
        case "pc":
          return nb.timeline.filter((entry) => entry.category === "pc").length > 0
            ? `${nb.timeline.filter((entry) => entry.category === "pc").length} registos`
            : undefined;
        default:
          return undefined;
      }
    },
    [nb]
  );

  const completedHabits = nb.habits.filter((h) => h.completed).length;
  const fragments = nb.fragments ?? [];
  const totalEntries =
    nb.mood.emotions.length +
    completedHabits +
    nb.multimedia.length +
    nb.novidades.length +
    nb.social.length;

  const handleOpenFragment = useCallback(
    (fragmentId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({ pathname: "/notebook/fragment/[id]" as any, params: { id: fragmentId, date } });
    },
    [date, router]
  );

  const miniTimelineEntries = useMemo(() => {
    return nb.timeline
      .slice()
      .sort((a, b) => {
        const aPriority = a.isHighlight ? 0 : 1;
        const bPriority = b.isHighlight ? 0 : 1;
        if (aPriority !== bPriority) return aPriority - bPriority;
        return (a.time ?? "").localeCompare(b.time ?? "");
      })
      .slice(0, 6);
  }, [nb.timeline]);

  const ratingColors = ["", theme.rating1, theme.rating2, theme.rating3, theme.rating4, theme.rating5];

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Animated.View style={[styles.innerContainer, { opacity: fadeAnim }]}>
          <View style={[styles.coverHeader, { paddingTop: insets.top + 12 }]}>
            <View style={styles.paperEdgeTop} />
            <View style={styles.paperEdgeBottom} />

            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              testID="back-button"
            >
              <ArrowLeft size={20} color={theme.deepBrown} />
            </TouchableOpacity>

            <Animated.View style={[styles.coverContent, { transform: [{ translateY: slideAnim }] }]}>
              {isToday(date) && (
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>HOJE</Text>
                </View>
              )}

              {(() => {
                const d = parseDateKey(date);
                const monthsShort = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
                const weekdays = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
                return (
                  <View style={styles.miniCalendar}>
                    <View style={styles.miniCalTop}>
                      <Text style={styles.miniCalMonth}>{monthsShort[d.getMonth()]}</Text>
                    </View>
                    <View style={styles.miniCalBottom}>
                      <Text style={styles.miniCalDay}>{d.getDate()}</Text>
                      <Text style={styles.miniCalWeekday}>{weekdays[d.getDay()]}</Text>
                    </View>
                  </View>
                );
              })()}

              <View style={styles.ratingArea}>
                <View style={styles.coverEmojiBadge}>
                  <Text style={styles.coverEmojiText}>{coverEmoji}</Text>
                </View>
                <RatingStars rating={nb.dayRating} onRate={handleRating} size={26} />
                {nb.dayRating > 0 && (
                  <View style={[styles.ratingIndicator, { backgroundColor: ratingColors[nb.dayRating] + "18" }]}>
                    <Star size={12} color={ratingColors[nb.dayRating]} fill={ratingColors[nb.dayRating]} />
                    <Text style={[styles.ratingIndicatorText, { color: ratingColors[nb.dayRating] }]}>
                      {nb.dayRating}/5
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.statsBar}>
                <View style={styles.statChip}>
                  <Text style={styles.statChipNum}>{totalEntries}</Text>
                  <Text style={styles.statChipLabel}>entradas</Text>
                </View>
                <View style={styles.statDot} />
                <View style={styles.statChip}>
                  <Text style={styles.statChipNum}>{nb.mood.emotions.length}</Text>
                  <Text style={styles.statChipLabel}>emoções</Text>
                </View>
                <View style={styles.statDot} />
                <View style={styles.statChip}>
                  <Text style={styles.statChipNum}>{completedHabits}</Text>
                  <Text style={styles.statChipLabel}>hábitos</Text>
                </View>
              </View>
            </Animated.View>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Como ficou o dia</Text>
              <View style={styles.dayTagsWrap}>
                {(nb.dayTags ?? []).map((tag) => (
                  <View key={tag} style={styles.dayTagPill}>
                    <Text style={styles.dayTagText}>{tag}</Text>
                  </View>
                ))}
                {(nb.dayTags ?? []).length === 0 ? (
                  <Text style={styles.emptyInlineText}>Sem day tags selecionadas.</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Destaques</Text>
              <View style={styles.highlightsList}>
                {highlightEntries.map((entry) => (
                  <View key={entry.id} style={styles.highlightCard}>
                    <View style={[styles.highlightDot, { backgroundColor: CATEGORY_COLOR_MAP[entry.category]?.color ?? theme.warmBrown }]} />
                    <Text style={styles.highlightEmoji}>{entry.emoji ?? CATEGORY_COLOR_MAP[entry.category]?.emoji ?? "✨"}</Text>
                    <View style={styles.highlightCopy}>
                      <Text style={styles.highlightTitle} numberOfLines={1}>{entry.title}</Text>
                      {entry.subtitle ? <Text style={styles.highlightSubtitle} numberOfLines={1}>{entry.subtitle}</Text> : null}
                    </View>
                  </View>
                ))}
                {highlightEntries.length === 0 ? (
                  <Text style={styles.emptyInlineText}>Ainda não há momentos destacados neste dia.</Text>
                ) : null}
              </View>
            </View>

            {selectedMarcoEntry ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Marco selecionado</Text>
                <View style={styles.selectedMarcoCard}>
                  <View style={styles.selectedMarcoHeader}>
                    <Text style={styles.selectedMarcoEmoji}>
                      {selectedMarcoEntry.emoji ?? CATEGORY_COLOR_MAP[selectedMarcoEntry.category]?.emoji ?? "🏆"}
                    </Text>
                    <View style={styles.selectedMarcoCopy}>
                      <Text style={styles.selectedMarcoTitle}>{selectedMarcoEntry.title}</Text>
                      <Text style={styles.selectedMarcoMeta}>
                        {[formatCompactTime(selectedMarcoEntry.time), selectedMarcoEntry.subtitle || "Marco deste dia"].filter(Boolean).join(" · ")}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}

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
                {nb.tags.map((tag, i) => (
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

            {miniTimelineEntries.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Checkpoints do dia</Text>
                <View style={styles.miniTimeline}>
                  {miniTimelineEntries.map((entry: (typeof miniTimelineEntries)[number]) => {
                    const color = CATEGORY_COLOR_MAP[entry.category]?.color ?? theme.warmBrown;
                    const emoji = entry.emoji ?? CATEGORY_COLOR_MAP[entry.category]?.emoji ?? "•";
                    return (
                      <View key={entry.id} style={styles.miniTimelineItem}>
                        <Text style={styles.miniTimelineTime}>{formatCompactTime(entry.time)}</Text>
                        <View style={[styles.miniTimelineDot, { backgroundColor: color }]} />
                        <View style={styles.miniTimelineCopy}>
                          <Text style={styles.miniTimelineTitle} numberOfLines={1}>{entry.title}</Text>
                          <Text style={styles.miniTimelineMeta} numberOfLines={1}>
                            {emoji} {entry.isHighlight ? "Destaque" : "Registo"}
                          </Text>
                        </View>
                        {entry.isHighlight ? <Text style={styles.miniTimelineStar}>★</Text> : null}
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {fragments.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Fragmentos deste dia</Text>
                <View style={styles.fragmentsList}>
                  {fragments.map((fragment) => (
                    <FragmentCard
                      key={fragment.id}
                      fragment={fragment}
                      compact
                      onPress={() => handleOpenFragment(fragment.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  innerContainer: {
    flex: 1,
  },
  coverHeader: {
    backgroundColor: theme.marbleLight,
    paddingHorizontal: 24,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: theme.sand,
    position: "relative",
    overflow: "hidden",
  },
  paperEdgeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: theme.sandDark,
    opacity: 0.3,
  },
  paperEdgeBottom: {
    position: "absolute",
    bottom: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: theme.sand,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  coverContent: {
    gap: 16,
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
  miniCalendar: {
    width: 100,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: theme.cream,
    borderWidth: 1,
    borderColor: theme.sand,
    alignSelf: "flex-start",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  miniCalTop: {
    backgroundColor: theme.sandDark,
    paddingVertical: 6,
    alignItems: "center",
  },
  miniCalMonth: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.warmBrown,
    fontStyle: "italic" as const,
    letterSpacing: 0.5,
  },
  miniCalBottom: {
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: theme.marbleLight,
  },
  miniCalDay: {
    fontSize: 42,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    lineHeight: 48,
    letterSpacing: -1,
  },
  miniCalWeekday: {
    fontSize: 11,
    fontWeight: "500" as const,
    color: theme.taupe,
    marginTop: 2,
    textTransform: "capitalize" as const,
  },
  ratingArea: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  coverEmojiBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.sand,
  },
  coverEmojiText: {
    fontSize: 22,
  },
  ratingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  ratingIndicatorText: {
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
  statChipNum: {
    fontSize: 18,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  statChipLabel: {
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 8,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    marginBottom: 12,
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
  dayTagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  dayTagPill: {
    backgroundColor: theme.cream,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  dayTagText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.warmBrown,
  },
  highlightsList: {
    gap: 10,
  },
  highlightCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  highlightDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  highlightEmoji: {
    fontSize: 18,
  },
  highlightCopy: {
    flex: 1,
    gap: 2,
  },
  highlightTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  highlightSubtitle: {
    fontSize: 12,
    color: theme.taupe,
  },
  selectedMarcoCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: "#FFF8E7",
    borderWidth: 1,
    borderColor: theme.gold,
  },
  selectedMarcoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  selectedMarcoEmoji: {
    fontSize: 28,
  },
  selectedMarcoCopy: {
    flex: 1,
    gap: 4,
  },
  selectedMarcoTitle: {
    fontSize: 15,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  selectedMarcoMeta: {
    fontSize: 12,
    color: theme.darkBrown,
    lineHeight: 18,
  },
  emptyInlineText: {
    fontSize: 13,
    color: theme.taupe,
    fontStyle: "italic" as const,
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
  miniTimeline: {
    gap: 8,
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  miniTimelineItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  miniTimelineTime: {
    width: 42,
    fontSize: 11,
    fontWeight: "700" as const,
    color: theme.taupe,
    fontVariant: ["tabular-nums"],
  },
  miniTimelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  miniTimelineCopy: {
    flex: 1,
    gap: 1,
  },
  miniTimelineTitle: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  miniTimelineMeta: {
    fontSize: 11,
    color: theme.taupe,
  },
  miniTimelineStar: {
    fontSize: 12,
    color: theme.gold,
    fontWeight: "800" as const,
  },
  fragmentsList: {
    gap: 12,
  },
});
