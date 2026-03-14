import React, { useCallback, useMemo, useState, useRef } from "react";
import {
  Animated,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Flame,
  Library,
  Star,
  ChevronRight,
  X,
  Pencil,
} from "lucide-react-native";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { useProfile } from "@/providers/ProfileProvider";
import { formatShortDate } from "@/utils/date";
import {
  getNotebooksForPeriod,
  computeStreak,
  computeTotalEntries,
  computeHabitInsights,
  computeMediaInsights,
  computeSocialInsights,
  computeNovidadesInsights,
  computeHighlights,
  HighlightMemory,
} from "@/utils/insights";

const AVATAR_EMOJIS = [
  "📖", "🌙", "✨", "🦊", "🐻", "🌿", "🌸", "🍂",
  "☀️", "🌊", "🎨", "🎵", "🦋", "🐱", "🐶", "🌻",
  "🍀", "🔥", "💫", "🧸", "🪴", "🌈", "⭐", "🎯",
  "🧠", "💜", "🤍", "🖤", "🩵", "❤️", "🩷", "💛",
];

type Period = "week" | "month";

export default function ProfileTabScreen() {
  const insets = useSafeAreaInsets();
  const { notebooks, allDates } = useNotebooks();
  const { profile, updateName, updateAvatar } = useProfile();

  const [period, setPeriod] = useState<Period>("week");
  const [showEmojiModal, setShowEmojiModal] = useState(false);
  const [showMemoriesModal, setShowMemoriesModal] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);

  const avatarScale = useRef(new Animated.Value(1)).current;

  const periodNbs = useMemo(
    () => getNotebooksForPeriod(notebooks, period),
    [notebooks, period]
  );
  const streak = useMemo(() => computeStreak(notebooks), [notebooks]);
  const totalEntries = useMemo(() => computeTotalEntries(periodNbs), [periodNbs]);
  const habitInsights = useMemo(() => computeHabitInsights(periodNbs), [periodNbs]);
  const mediaInsights = useMemo(() => computeMediaInsights(periodNbs), [periodNbs]);
  const socialInsights = useMemo(() => computeSocialInsights(periodNbs), [periodNbs]);
  const novidadesInsights = useMemo(() => computeNovidadesInsights(periodNbs), [periodNbs]);
  const highlights = useMemo(
    () => computeHighlights(notebooks, period),
    [notebooks, period]
  );

  const periodLabel = period === "week" ? "esta semana" : "este mês";

  const onAvatarPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.spring(avatarScale, { toValue: 1.15, useNativeDriver: true, speed: 40, bounciness: 12 }),
      Animated.spring(avatarScale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 8 }),
    ]).start();
    setShowEmojiModal(true);
  }, [avatarScale]);

  const selectEmoji = useCallback(
    (emoji: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      updateAvatar(emoji);
      setShowEmojiModal(false);
    },
    [updateAvatar]
  );

  const finishEditingName = useCallback(() => {
    const trimmed = nameInput.trim();
    if (trimmed.length > 0) {
      updateName(trimmed);
    } else {
      setNameInput(profile.name);
    }
    setEditingName(false);
  }, [nameInput, updateName, profile.name]);

  const cardScaleRef = useRef<Record<string, Animated.Value>>({});
  const getCardScale = useCallback((key: string) => {
    if (!cardScaleRef.current[key]) {
      cardScaleRef.current[key] = new Animated.Value(1);
    }
    return cardScaleRef.current[key];
  }, []);

  const onCardPressIn = useCallback((key: string) => {
    Animated.spring(getCardScale(key), {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 50,
      bounciness: 6,
    }).start();
  }, [getCardScale]);

  const onCardPressOut = useCallback((key: string) => {
    Animated.spring(getCardScale(key), {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 8,
    }).start();
  }, [getCardScale]);

  const renderMemoryItem = useCallback(
    ({ item }: { item: HighlightMemory }) => (
      <View style={styles.memoryCard}>
        <View style={styles.memoryLeft}>
          <Text style={styles.memoryEmoji}>{item.emoji}</Text>
          <View style={styles.memoryDot} />
        </View>
        <View style={styles.memoryContent}>
          <Text style={styles.memoryDate}>{formatShortDate(item.date)}</Text>
          <Text style={styles.memoryTitle} numberOfLines={2}>
            {item.title}
          </Text>
          {item.subtitle ? (
            <Text style={styles.memorySubtitle} numberOfLines={1}>
              {item.subtitle}
            </Text>
          ) : null}
          {item.rating ? (
            <View style={styles.memoryRating}>
              {Array.from({ length: item.rating }).map((_, i) => (
                <Star key={i} size={12} color={theme.gold} fill={theme.gold} />
              ))}
            </View>
          ) : null}
        </View>
        <View
          style={[
            styles.memoryBadge,
            {
              backgroundColor:
                item.type === "highlight" ? "#FFF8E7" : "#F0E8F5",
            },
          ]}
        >
          <Text style={styles.memoryBadgeText}>
            {item.type === "highlight" ? "⭐" : "📕"}
          </Text>
        </View>
      </View>
    ),
    []
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <Animated.View style={{ transform: [{ scale: avatarScale }] }}>
            <Pressable
              onPress={onAvatarPress}
              style={styles.avatarCircle}
              testID="avatar-button"
            >
              <Text style={styles.avatarEmoji}>{profile.avatarEmoji}</Text>
            </Pressable>
          </Animated.View>

          {editingName ? (
            <TextInput
              style={styles.nameInput}
              value={nameInput}
              onChangeText={setNameInput}
              onBlur={finishEditingName}
              onSubmitEditing={finishEditingName}
              autoFocus
              selectTextOnFocus
              maxLength={30}
              testID="name-input"
            />
          ) : (
            <TouchableOpacity
              onPress={() => {
                setNameInput(profile.name);
                setEditingName(true);
              }}
              style={styles.nameRow}
              activeOpacity={0.7}
            >
              <Text style={styles.nameText}>{profile.name}</Text>
              <Pencil size={14} color={theme.taupe} />
            </TouchableOpacity>
          )}

          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Flame size={14} color="#D4704A" />
              <Text style={styles.badgeText}>
                {streak} {streak === 1 ? "dia" : "dias"}
              </Text>
            </View>
            <View style={[styles.badge, styles.badgeAlt]}>
              <Library size={14} color={theme.warmBrown} />
              <Text style={styles.badgeText}>{allDates.length} notebooks</Text>
            </View>
          </View>
        </View>

        {/* TOGGLE */}
        <View style={styles.toggleContainer}>
          <Pressable
            onPress={() => {
              setPeriod("week");
              Haptics.selectionAsync();
            }}
            style={[
              styles.togglePill,
              period === "week" && styles.togglePillActive,
            ]}
          >
            <Text
              style={[
                styles.toggleText,
                period === "week" && styles.toggleTextActive,
              ]}
            >
              Semana
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setPeriod("month");
              Haptics.selectionAsync();
            }}
            style={[
              styles.togglePill,
              period === "month" && styles.togglePillActive,
            ]}
          >
            <Text
              style={[
                styles.toggleText,
                period === "month" && styles.toggleTextActive,
              ]}
            >
              Mês
            </Text>
          </Pressable>
        </View>

        {/* STATS */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{periodNbs.length}</Text>
            <Text style={styles.statLabel}>dias registados</Text>
          </View>
          <View style={[styles.statCard, styles.statCardAccent]}>
            <Text style={[styles.statNumber, { color: theme.white }]}>
              {totalEntries}
            </Text>
            <Text style={[styles.statLabel, { color: "rgba(255,255,255,0.8)" }]}>
              entradas
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{streak}</Text>
            <Text style={styles.statLabel}>streak</Text>
          </View>
        </View>

        {/* HABITS INSIGHT */}
        <Animated.View
          style={[
            styles.insightCard,
            { transform: [{ scale: getCardScale("habits") }] },
          ]}
        >
          <Pressable
            onPressIn={() => onCardPressIn("habits")}
            onPressOut={() => onCardPressOut("habits")}
          >
            <View style={styles.insightHeader}>
              <View
                style={[styles.insightIcon, { backgroundColor: "#DFF0EC" }]}
              >
                <Text style={styles.insightIconText}>⚡</Text>
              </View>
              <Text style={styles.insightTitle}>Hábitos</Text>
              <View style={styles.insightBadge}>
                <Text style={styles.insightBadgeText}>
                  {habitInsights.overallRate}%
                </Text>
              </View>
            </View>

            {habitInsights.habits.length > 0 ? (
              <View style={styles.habitBars}>
                {habitInsights.habits.map((h) => (
                  <View key={h.id} style={styles.habitRow}>
                    <Text style={styles.habitIcon}>{h.icon}</Text>
                    <View style={styles.habitBarBg}>
                      <View
                        style={[
                          styles.habitBarFill,
                          {
                            width: `${Math.max(h.completionRate, 3)}%` as const,
                            backgroundColor: h.completionRate >= 70 ? "#5A9E8F" : h.completionRate >= 40 ? "#C9A04E" : "#C4786A",
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.habitPercent}>{h.completionRate}%</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.insightEmpty}>
                Sem hábitos registados {periodLabel}
              </Text>
            )}

            {habitInsights.overallRate > 0 && (
              <Text style={styles.insightPhrase}>
                Completaste {habitInsights.overallRate}% dos teus hábitos{" "}
                {periodLabel} 💪
              </Text>
            )}
          </Pressable>
        </Animated.View>

        {/* MEDIA INSIGHT */}
        <Animated.View
          style={[
            styles.insightCard,
            { transform: [{ scale: getCardScale("media") }] },
          ]}
        >
          <Pressable
            onPressIn={() => onCardPressIn("media")}
            onPressOut={() => onCardPressOut("media")}
          >
            <View style={styles.insightHeader}>
              <View
                style={[styles.insightIcon, { backgroundColor: "#F5EFD8" }]}
              >
                <Text style={styles.insightIconText}>🎬</Text>
              </View>
              <Text style={styles.insightTitle}>Multimédia</Text>
              <View style={styles.insightBadge}>
                <Text style={styles.insightBadgeText}>
                  {mediaInsights.total}
                </Text>
              </View>
            </View>

            {mediaInsights.total > 0 ? (
              <>
                <View style={styles.mediaGrid}>
                  {[
                    { label: "Filmes", count: mediaInsights.movies, emoji: "🎬" },
                    { label: "Séries", count: mediaInsights.series, emoji: "📺" },
                    { label: "Podcasts", count: mediaInsights.podcasts, emoji: "🎙️" },
                    { label: "Livros", count: mediaInsights.books, emoji: "📚" },
                  ]
                    .filter((m) => m.count > 0)
                    .map((m) => (
                      <View key={m.label} style={styles.mediaChip}>
                        <Text style={styles.mediaChipEmoji}>{m.emoji}</Text>
                        <Text style={styles.mediaChipCount}>{m.count}</Text>
                        <Text style={styles.mediaChipLabel}>{m.label}</Text>
                      </View>
                    ))}
                </View>
                {mediaInsights.bestItem && (
                  <View style={styles.bestItemRow}>
                    <Star size={13} color={theme.gold} fill={theme.gold} />
                    <Text style={styles.bestItemText} numberOfLines={1}>
                      Favorito: {mediaInsights.bestItem.title} (
                      {mediaInsights.bestItem.rating}★)
                    </Text>
                  </View>
                )}
              </>
            ) : (
              <Text style={styles.insightEmpty}>
                Nenhum conteúdo registado {periodLabel}
              </Text>
            )}
          </Pressable>
        </Animated.View>

        {/* SOCIAL INSIGHT */}
        <Animated.View
          style={[
            styles.insightCard,
            { transform: [{ scale: getCardScale("social") }] },
          ]}
        >
          <Pressable
            onPressIn={() => onCardPressIn("social")}
            onPressOut={() => onCardPressOut("social")}
          >
            <View style={styles.insightHeader}>
              <View
                style={[styles.insightIcon, { backgroundColor: "#E4F0E8" }]}
              >
                <Text style={styles.insightIconText}>👥</Text>
              </View>
              <Text style={styles.insightTitle}>Social</Text>
              <View style={styles.insightBadge}>
                <Text style={styles.insightBadgeText}>
                  {socialInsights.totalInteractions}
                </Text>
              </View>
            </View>

            {socialInsights.people.length > 0 ? (
              <View style={styles.socialList}>
                {socialInsights.people.map((p, i) => (
                  <View key={p.name} style={styles.socialRow}>
                    <View style={styles.socialRank}>
                      <Text style={styles.socialRankText}>{i + 1}</Text>
                    </View>
                    <Text style={styles.socialName} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text style={styles.socialCount}>
                      {p.count}×
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.insightEmpty}>
                Sem interações registadas {periodLabel}
              </Text>
            )}
          </Pressable>
        </Animated.View>

        {/* NOVIDADES INSIGHT */}
        <Animated.View
          style={[
            styles.insightCard,
            { transform: [{ scale: getCardScale("novidades") }] },
          ]}
        >
          <Pressable
            onPressIn={() => onCardPressIn("novidades")}
            onPressOut={() => onCardPressOut("novidades")}
          >
            <View style={styles.insightHeader}>
              <View
                style={[styles.insightIcon, { backgroundColor: "#FFF4E0" }]}
              >
                <Text style={styles.insightIconText}>✨</Text>
              </View>
              <Text style={styles.insightTitle}>Novidades</Text>
              <View style={styles.insightBadge}>
                <Text style={styles.insightBadgeText}>
                  {novidadesInsights.total}
                </Text>
              </View>
            </View>

            {novidadesInsights.total > 0 ? (
              <>
                <View style={styles.novidadeChips}>
                  {novidadesInsights.byCategory.map((c) => (
                    <View key={c.category} style={styles.novidadeChip}>
                      <Text style={styles.novidadeChipEmoji}>{c.icon}</Text>
                      <Text style={styles.novidadeChipText}>
                        {c.count} {c.category}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.insightPhrase}>
                  Experimentaste {novidadesInsights.total}{" "}
                  {novidadesInsights.total === 1
                    ? "coisa nova"
                    : "coisas novas"}{" "}
                  {periodLabel} 🌟
                </Text>
              </>
            ) : (
              <Text style={styles.insightEmpty}>
                Nenhuma novidade registada {periodLabel}
              </Text>
            )}
          </Pressable>
        </Animated.View>

        {/* HIGHLIGHTS */}
        <View style={styles.highlightsSection}>
          <Text style={styles.highlightsSectionTitle}>Destaques</Text>

          <View style={styles.highlightsCounters}>
            <View style={styles.highlightCounter}>
              <Text style={styles.highlightCounterEmoji}>⭐</Text>
              <Text style={styles.highlightCounterNumber}>
                {highlights.highlightCount}
              </Text>
              <Text style={styles.highlightCounterLabel}>momentos</Text>
            </View>
            <View style={styles.highlightDivider} />
            <View style={styles.highlightCounter}>
              <Text style={styles.highlightCounterEmoji}>📕</Text>
              <Text style={styles.highlightCounterNumber}>
                {highlights.closedDayCount}
              </Text>
              <Text style={styles.highlightCounterLabel}>dias fechados</Text>
            </View>
          </View>

          {highlights.memories.length > 0 && (
            <TouchableOpacity
              style={styles.memoriesButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowMemoriesModal(true);
              }}
              activeOpacity={0.8}
              testID="memories-button"
            >
              <Text style={styles.memoriesButtonText}>Ver memórias</Text>
              <ChevronRight size={16} color={theme.warmBrown} />
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* EMOJI MODAL */}
      <Modal
        visible={showEmojiModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowEmojiModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowEmojiModal(false)}
        >
          <View />
        </Pressable>
        <View style={[styles.emojiModal, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.emojiModalHandle} />
          <Text style={styles.emojiModalTitle}>Escolhe o teu avatar</Text>
          <View style={styles.emojiGrid}>
            {AVATAR_EMOJIS.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                style={[
                  styles.emojiOption,
                  profile.avatarEmoji === emoji && styles.emojiOptionSelected,
                ]}
                onPress={() => selectEmoji(emoji)}
                activeOpacity={0.7}
              >
                <Text style={styles.emojiOptionText}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* MEMORIES MODAL */}
      <Modal
        visible={showMemoriesModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowMemoriesModal(false)}
      >
        <View style={[styles.memoriesModalContainer, { paddingTop: insets.top }]}>
          <View style={styles.memoriesModalHeader}>
            <Text style={styles.memoriesModalTitle}>Memórias</Text>
            <TouchableOpacity
              onPress={() => setShowMemoriesModal(false)}
              style={styles.memoriesCloseBtn}
              hitSlop={12}
            >
              <X size={20} color={theme.deepBrown} />
            </TouchableOpacity>
          </View>

          <View style={styles.memoriesToggleRow}>
            <Pressable
              onPress={() => { setPeriod("week"); Haptics.selectionAsync(); }}
              style={[styles.togglePillSmall, period === "week" && styles.togglePillSmallActive]}
            >
              <Text style={[styles.toggleTextSmall, period === "week" && styles.toggleTextSmallActive]}>
                Semana
              </Text>
            </Pressable>
            <Pressable
              onPress={() => { setPeriod("month"); Haptics.selectionAsync(); }}
              style={[styles.togglePillSmall, period === "month" && styles.togglePillSmallActive]}
            >
              <Text style={[styles.toggleTextSmall, period === "month" && styles.toggleTextSmallActive]}>
                Mês
              </Text>
            </Pressable>
          </View>

          {highlights.memories.length > 0 ? (
            <FlatList
              data={highlights.memories}
              keyExtractor={(item, i) => `${item.date}-${item.type}-${i}`}
              renderItem={renderMemoryItem}
              contentContainerStyle={[
                styles.memoriesList,
                { paddingBottom: insets.bottom + 20 },
              ]}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <View style={styles.memoriesEmpty}>
              <Text style={styles.memoriesEmptyEmoji}>🌿</Text>
              <Text style={styles.memoriesEmptyText}>
                Sem memórias {periodLabel}
              </Text>
              <Text style={styles.memoriesEmptyHint}>
                Marca momentos com ⭐ ou fecha dias para criar memórias
              </Text>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 16,
  },

  header: {
    alignItems: "center" as const,
    paddingVertical: 16,
    gap: 10,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.cream,
    borderWidth: 3,
    borderColor: theme.sand,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  avatarEmoji: {
    fontSize: 36,
  },
  nameRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
  },
  nameText: {
    fontSize: 22,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  nameInput: {
    fontSize: 22,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    borderBottomWidth: 2,
    borderBottomColor: theme.warmBrown,
    paddingVertical: 2,
    paddingHorizontal: 8,
    minWidth: 120,
    textAlign: "center" as const,
  },
  badgeRow: {
    flexDirection: "row" as const,
    gap: 8,
    marginTop: 2,
  },
  badge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 5,
    backgroundColor: "#FFF3E8",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeAlt: {
    backgroundColor: theme.cream,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },

  toggleContainer: {
    flexDirection: "row" as const,
    backgroundColor: theme.sand,
    borderRadius: 16,
    padding: 3,
  },
  togglePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    alignItems: "center" as const,
  },
  togglePillActive: {
    backgroundColor: theme.white,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  toggleTextActive: {
    color: theme.deepBrown,
  },

  statsRow: {
    flexDirection: "row" as const,
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: theme.white,
    paddingVertical: 18,
    alignItems: "center" as const,
    gap: 4,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  statCardAccent: {
    backgroundColor: theme.warmBrown,
    borderColor: theme.warmBrown,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.6,
  },

  insightCard: {
    borderRadius: 24,
    backgroundColor: theme.white,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  insightHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginBottom: 14,
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  insightIconText: {
    fontSize: 18,
  },
  insightTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    marginLeft: 10,
  },
  insightBadge: {
    backgroundColor: theme.cream,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  insightBadgeText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.warmBrown,
  },
  insightPhrase: {
    fontSize: 13,
    color: theme.darkBrown,
    marginTop: 12,
    lineHeight: 18,
    fontStyle: "italic" as const,
  },
  insightEmpty: {
    fontSize: 14,
    color: theme.taupe,
    textAlign: "center" as const,
    paddingVertical: 12,
  },

  habitBars: {
    gap: 8,
  },
  habitRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  habitIcon: {
    fontSize: 16,
    width: 24,
    textAlign: "center" as const,
  },
  habitBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: theme.marbleDark,
    borderRadius: 4,
    overflow: "hidden" as const,
  },
  habitBarFill: {
    height: 8,
    borderRadius: 4,
  },
  habitPercent: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.darkBrown,
    width: 36,
    textAlign: "right" as const,
  },

  mediaGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
  },
  mediaChip: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: "#FBF7EE",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    gap: 5,
  },
  mediaChipEmoji: {
    fontSize: 16,
  },
  mediaChipCount: {
    fontSize: 16,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  mediaChipLabel: {
    fontSize: 12,
    color: theme.darkBrown,
    fontWeight: "500" as const,
  },
  bestItemRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.marbleDark,
  },
  bestItemText: {
    flex: 1,
    fontSize: 13,
    color: theme.darkBrown,
    fontStyle: "italic" as const,
  },

  socialList: {
    gap: 8,
  },
  socialRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  socialRank: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#E4F0E8",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  socialRankText: {
    fontSize: 12,
    fontWeight: "800" as const,
    color: "#5A8E6E",
  },
  socialName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  socialCount: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.taupe,
  },

  novidadeChips: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
  },
  novidadeChip: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: "#FFF8EB",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    gap: 5,
  },
  novidadeChipEmoji: {
    fontSize: 14,
  },
  novidadeChipText: {
    fontSize: 13,
    color: theme.darkBrown,
    fontWeight: "600" as const,
  },

  highlightsSection: {
    borderRadius: 24,
    backgroundColor: "#FBF6EE",
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: theme.goldLight,
  },
  highlightsSectionTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  highlightsCounters: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
  },
  highlightCounter: {
    flex: 1,
    alignItems: "center" as const,
    gap: 4,
  },
  highlightCounterEmoji: {
    fontSize: 22,
  },
  highlightCounterNumber: {
    fontSize: 26,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  highlightCounterLabel: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  highlightDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.goldLight,
  },
  memoriesButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: theme.white,
    paddingVertical: 12,
    borderRadius: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  memoriesButtonText: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.warmBrown,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  emojiModal: {
    backgroundColor: theme.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
  },
  emojiModalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.sand,
    alignSelf: "center" as const,
    marginBottom: 16,
  },
  emojiModalTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    textAlign: "center" as const,
    marginBottom: 18,
  },
  emojiGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    justifyContent: "center" as const,
    gap: 6,
  },
  emojiOption: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: theme.marbleLight,
  },
  emojiOptionSelected: {
    backgroundColor: theme.cream,
    borderWidth: 2,
    borderColor: theme.warmBrown,
  },
  emojiOptionText: {
    fontSize: 26,
  },

  memoriesModalContainer: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  memoriesModalHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.sand,
  },
  memoriesModalTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  memoriesCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.cream,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  memoriesToggleRow: {
    flexDirection: "row" as const,
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: theme.sand,
    borderRadius: 12,
    padding: 3,
  },
  togglePillSmall: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center" as const,
  },
  togglePillSmallActive: {
    backgroundColor: theme.white,
  },
  toggleTextSmall: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  toggleTextSmallActive: {
    color: theme.deepBrown,
  },
  memoriesList: {
    padding: 20,
    gap: 12,
  },
  memoryCard: {
    flexDirection: "row" as const,
    backgroundColor: theme.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 12,
  },
  memoryLeft: {
    alignItems: "center" as const,
    gap: 6,
  },
  memoryEmoji: {
    fontSize: 24,
  },
  memoryDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.sandDark,
  },
  memoryContent: {
    flex: 1,
    gap: 3,
  },
  memoryDate: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  memoryTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
    lineHeight: 20,
  },
  memorySubtitle: {
    fontSize: 13,
    color: theme.darkBrown,
  },
  memoryRating: {
    flexDirection: "row" as const,
    gap: 2,
    marginTop: 2,
  },
  memoryBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  memoryBadgeText: {
    fontSize: 14,
  },
  memoriesEmpty: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    padding: 40,
  },
  memoriesEmptyEmoji: {
    fontSize: 40,
  },
  memoriesEmptyText: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  memoriesEmptyHint: {
    fontSize: 14,
    color: theme.taupe,
    textAlign: "center" as const,
    lineHeight: 20,
  },
});
