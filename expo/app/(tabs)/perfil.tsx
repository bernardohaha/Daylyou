import React, { useCallback, useMemo, useState, useRef, ReactNode } from "react";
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
  Settings,
  Plus,
  Trash2,
  MapPin,
} from "lucide-react-native";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { useProfile } from "@/providers/ProfileProvider";
import { DEFAULT_HABITS, EMOTIONS, HABIT_EMOJIS, OBJECTIVES_PREDEFINED } from "@/constants/notebook";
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
import { CustomHabit, ObjectiveCardCategory } from "@/types/notebook";

const AVATAR_EMOJIS = [
  "📖", "🌙", "✨", "🦊", "🐻", "🌿", "🌸", "🍂",
  "☀️", "🌊", "🎨", "🎵", "🦋", "🐱", "🐶", "🌻",
  "🍀", "🔥", "💫", "🧸", "🪴", "🌈", "⭐", "🎯",
  "🧠", "💜", "🤍", "🖤", "🩵", "❤️", "🩷", "💛",
];

const EMOTION_EMOJIS = [
  "😊", "😌", "⚡", "🙏", "🔥", "❤️", "🎨", "🤔",
  "🌅", "😰", "😴", "😢", "😤", "😩", "🥺", "😐",
  "😲", "🦁", "✨", "🧘", "🥰", "🤩", "😎", "🫠",
  "💀", "🤗", "😡", "🫣", "🥱", "🤯",
];

interface SettingsCategory {
  key: string;
  label: string;
  emoji: string;
  bgColor: string;
  description: string;
}

const SETTINGS_CATEGORIES: SettingsCategory[] = [
  { key: "contacts", label: "Social", emoji: "👥", bgColor: "#E4F0E8", description: "Amigos e pessoas" },
  { key: "locations", label: "Locais", emoji: "📍", bgColor: "#F5E4E1", description: "Locais habituais" },
  { key: "habits", label: "Hábitos", emoji: "⚡", bgColor: "#DFF0EC", description: "Hábitos diários" },
  { key: "emotions", label: "Emoções", emoji: "🌙", bgColor: "#E8EBF5", description: "Pills de emoção" },
  { key: "objectives", label: "Objetivos", emoji: "🎯", bgColor: "#FFF3CD", description: "Metas diárias" },
];

const OBJECTIVE_CATEGORY_OPTIONS: Array<{
  key: ObjectiveCardCategory;
  label: string;
  emoji: string;
  color: string;
}> = [
  { key: "sleep", label: "Sono", emoji: "😴", color: "#8B7EC4" },
  { key: "food", label: "Comida", emoji: "🍽️", color: "#C4916A" },
  { key: "custom", label: "Custom", emoji: "🪄", color: theme.warmBrown },
];

function getSettingsCount(
  key: string,
  settings: {
    contacts: string[];
    locations: string[];
    customEmotions: Array<{ label: string; emoji: string }>;
    objectives: Array<{ isActive: boolean }>;
  },
  customHabits: CustomHabit[]
): string {
  switch (key) {
    case "contacts": return `${settings.contacts.length}`;
    case "locations": return `${settings.locations.length}`;
    case "habits": return `${DEFAULT_HABITS.length + customHabits.length}`;
    case "emotions": return `${EMOTIONS.length + settings.customEmotions.length}`;
    case "objectives": return `${settings.objectives.filter((objective) => objective.isActive).length}`;
    default: return "0";
  }
}

interface SettingsListSectionProps {
  items: string[];
  emptyText: string;
  emptyHint: string;
  onRemove: (item: string) => void;
  renderItem: (item: string) => ReactNode;
}

function SettingsListSection({ items, emptyText, emptyHint, onRemove, renderItem }: SettingsListSectionProps) {
  if (items.length === 0) {
    return (
      <View style={styles.settingsEmptyBlock}>
        <Text style={styles.settingsEmptyText}>{emptyText}</Text>
        <Text style={styles.settingsEmptyHint}>{emptyHint}</Text>
      </View>
    );
  }
  return (
    <View style={styles.settingsList}>
      {items.map((item) => (
        <View key={item} style={styles.settingsListItem}>
          {renderItem(item)}
          <TouchableOpacity
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onRemove(item);
            }}
            hitSlop={8}
          >
            <Trash2 size={16} color={theme.error} />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

type Period = "week" | "month";

export default function ProfileTabScreen() {
  const insets = useSafeAreaInsets();
  const { notebooks, allDates, customHabits, addCustomHabit, removeCustomHabit } = useNotebooks();
  const {
    profile,
    settings,
    updateName,
    updateAvatar,
    addContact,
    removeContact,
    addLocation,
    removeLocation,
    addCustomEmotion,
    removeCustomEmotion,
    addObjective,
    removeObjective,
    toggleObjective,
  } = useProfile();

  const [period, setPeriod] = useState<Period>("week");
  const [showEmojiModal, setShowEmojiModal] = useState(false);
  const [showMemoriesModal, setShowMemoriesModal] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsCategory, setSettingsCategory] = useState<string | null>(null);
  const [newItemInput, setNewItemInput] = useState("");
  const [newItemEmoji, setNewItemEmoji] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [newObjectiveCategory, setNewObjectiveCategory] = useState<ObjectiveCardCategory>("custom");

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
  const predefinedObjectiveIds = useMemo(
    () => new Set(OBJECTIVES_PREDEFINED.map((objective) => objective.id)),
    []
  );
  const activeObjectives = useMemo(
    () => settings.objectives.filter((objective) => objective.isActive),
    [settings.objectives]
  );
  const predefinedObjectives = useMemo(
    () => settings.objectives.filter((objective) => predefinedObjectiveIds.has(objective.id)),
    [predefinedObjectiveIds, settings.objectives]
  );
  const customObjectives = useMemo(
    () => settings.objectives.filter((objective) => !predefinedObjectiveIds.has(objective.id)),
    [predefinedObjectiveIds, settings.objectives]
  );

  const onAvatarPress = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.spring(avatarScale, { toValue: 1.15, useNativeDriver: true, speed: 40, bounciness: 12 }),
      Animated.spring(avatarScale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 8 }),
    ]).start();
    setShowEmojiModal(true);
  }, [avatarScale]);

  const selectEmoji = useCallback(
    (emoji: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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

  const handleAddSettingsItem = useCallback(() => {
    const trimmed = newItemInput.trim();
    if (!trimmed) return;

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    switch (settingsCategory) {
      case "contacts":
        addContact(trimmed);
        break;
      case "locations":
        addLocation(trimmed);
        break;
      case "habits":
        addCustomHabit({
          id: `custom_${Date.now()}`,
          name: trimmed,
          icon: newItemEmoji || "✅",
        });
        break;
      case "emotions":
        addCustomEmotion({
          label: trimmed,
          emoji: newItemEmoji || "💫",
        });
        break;
      case "objectives":
        addObjective({
          label: trimmed,
          emoji: newItemEmoji || "🎯",
          cardCategory: newObjectiveCategory,
          isActive: true,
        });
        break;
    }

    setNewItemInput("");
    setNewItemEmoji("");
    setNewObjectiveCategory("custom");
    console.log("[Perfil] Added settings item:", settingsCategory, trimmed);
  }, [
    newItemInput,
    newItemEmoji,
    newObjectiveCategory,
    settingsCategory,
    addContact,
    addLocation,
    addCustomHabit,
    addCustomEmotion,
    addObjective,
  ]);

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
              void Haptics.selectionAsync();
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
              void Haptics.selectionAsync();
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

        {/* SETTINGS */}
        <View style={styles.settingsSection}>
          <View style={styles.settingsSectionHeader}>
            <Settings size={18} color={theme.warmBrown} />
            <Text style={styles.settingsSectionTitle}>Configurações</Text>
          </View>
          <Text style={styles.settingsSectionDesc}>
            Personaliza as categorias e opções do teu diário
          </Text>
          <View style={styles.settingsGrid}>
            {SETTINGS_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.key}
                style={styles.settingsCard}
                activeOpacity={0.7}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSettingsCategory(cat.key);
                  setShowSettingsModal(true);
                  setNewItemInput("");
                  setNewItemEmoji("");
                  setShowEmojiPicker(false);
                  setNewObjectiveCategory("custom");
                }}
                testID={`settings-${cat.key}`}
              >
                <View style={[styles.settingsCardIcon, { backgroundColor: cat.bgColor }]}>
                  <Text style={styles.settingsCardEmoji}>{cat.emoji}</Text>
                </View>
                <View style={styles.settingsCardInfo}>
                  <Text style={styles.settingsCardLabel}>{cat.label}</Text>
                  <Text style={styles.settingsCardDesc}>{cat.description}</Text>
                </View>
                <Text style={styles.settingsCardCount}>
                  {getSettingsCount(cat.key, settings, customHabits)}
                </Text>
                <ChevronRight size={14} color={theme.taupeLight} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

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
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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

      {/* SETTINGS MODAL */}
      <Modal
        visible={showSettingsModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View style={[styles.settingsModalContainer, { paddingTop: insets.top }]}>
          <View style={styles.settingsModalHeader}>
            <TouchableOpacity
              onPress={() => {
                setShowSettingsModal(false);
                setShowEmojiPicker(false);
              }}
              style={styles.settingsCloseBtn}
              hitSlop={12}
            >
              <X size={20} color={theme.deepBrown} />
            </TouchableOpacity>
            <Text style={styles.settingsModalTitle}>
              {SETTINGS_CATEGORIES.find((c) => c.key === settingsCategory)?.label ?? "Configurações"}
            </Text>
            <View style={{ width: 36 }} />
          </View>

          <ScrollView
            contentContainerStyle={[styles.settingsModalScroll, { paddingBottom: insets.bottom + 20 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {settingsCategory === "contacts" && (
              <SettingsListSection
                items={settings.contacts}
                emptyText="Ainda não adicionaste contactos"
                emptyHint="Adiciona os nomes dos teus amigos para os associar rapidamente às entradas do dia."
                onRemove={removeContact}
                renderItem={(item) => (
                  <View style={styles.settingsListItemContent}>
                    <View style={[styles.settingsItemDot, { backgroundColor: "#6A9E7E" }]} />
                    <Text style={styles.settingsItemText}>{item}</Text>
                  </View>
                )}
              />
            )}

            {settingsCategory === "locations" && (
              <SettingsListSection
                items={settings.locations}
                emptyText="Ainda não adicionaste locais"
                emptyHint="Adiciona os teus locais habituais para registo rápido."
                onRemove={removeLocation}
                renderItem={(item) => (
                  <View style={styles.settingsListItemContent}>
                    <MapPin size={14} color="#C4786A" />
                    <Text style={styles.settingsItemText}>{item}</Text>
                  </View>
                )}
              />
            )}

            {settingsCategory === "habits" && (
              <>
                <Text style={styles.settingsSubheader}>Hábitos padrão</Text>
                <View style={styles.settingsChipGrid}>
                  {DEFAULT_HABITS.map((h) => (
                    <View key={h.id} style={styles.settingsChipFixed}>
                      <Text style={styles.settingsChipEmoji}>{h.icon}</Text>
                      <Text style={styles.settingsChipText}>{h.name}</Text>
                    </View>
                  ))}
                </View>
                <Text style={[styles.settingsSubheader, { marginTop: 20 }]}>Hábitos personalizados</Text>
                {customHabits.length === 0 ? (
                  <View style={styles.settingsEmptyMini}>
                    <Text style={styles.settingsEmptyHintSmall}>Nenhum hábito personalizado adicionado</Text>
                  </View>
                ) : (
                  <View style={styles.settingsList}>
                    {customHabits.map((h) => (
                      <View key={h.id} style={styles.settingsListItem}>
                        <View style={styles.settingsListItemContent}>
                          <Text style={styles.settingsItemEmoji}>{h.icon}</Text>
                          <Text style={styles.settingsItemText}>{h.name}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            removeCustomHabit(h.id);
                          }}
                          hitSlop={8}
                        >
                          <Trash2 size={16} color={theme.error} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}

            {settingsCategory === "emotions" && (
              <>
                <Text style={styles.settingsSubheader}>Emoções padrão</Text>
                <View style={styles.settingsChipGrid}>
                  {EMOTIONS.map((e) => (
                    <View key={e.label} style={styles.settingsChipFixed}>
                      <Text style={styles.settingsChipEmoji}>{e.emoji}</Text>
                      <Text style={styles.settingsChipText}>{e.label}</Text>
                    </View>
                  ))}
                </View>
                <Text style={[styles.settingsSubheader, { marginTop: 20 }]}>Emoções personalizadas</Text>
                {settings.customEmotions.length === 0 ? (
                  <View style={styles.settingsEmptyMini}>
                    <Text style={styles.settingsEmptyHintSmall}>Nenhuma emoção personalizada adicionada</Text>
                  </View>
                ) : (
                  <View style={styles.settingsList}>
                    {settings.customEmotions.map((e) => (
                      <View key={e.label} style={styles.settingsListItem}>
                        <View style={styles.settingsListItemContent}>
                          <Text style={styles.settingsItemEmoji}>{e.emoji}</Text>
                          <Text style={styles.settingsItemText}>{e.label}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            removeCustomEmotion(e.label);
                          }}
                          hitSlop={8}
                        >
                          <Trash2 size={16} color={theme.error} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}

            {settingsCategory === "objectives" && (
              <>
                <Text style={styles.settingsSubheader}>Objetivos ativos</Text>
                {activeObjectives.length === 0 ? (
                  <View style={styles.settingsEmptyMini}>
                    <Text style={styles.settingsEmptyHintSmall}>Ainda não tens objetivos ativos</Text>
                  </View>
                ) : (
                  <View style={styles.activeObjectivesWrap}>
                    {activeObjectives.map((objective) => (
                      <View key={objective.id} style={styles.activeObjectivePill}>
                        <Text style={styles.activeObjectiveEmoji}>{objective.emoji}</Text>
                        <Text style={styles.activeObjectiveText}>{objective.label}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <Text style={[styles.settingsSubheader, { marginTop: 20 }]}>Objetivos sugeridos</Text>
                <View style={styles.objectivesList}>
                  {predefinedObjectives.map((objective) => {
                    const categoryOption = OBJECTIVE_CATEGORY_OPTIONS.find((option) => option.key === objective.cardCategory);
                    return (
                      <TouchableOpacity
                        key={objective.id}
                        style={[styles.objectiveCard, objective.isActive && styles.objectiveCardActive]}
                        activeOpacity={0.8}
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          toggleObjective(objective.id);
                        }}
                      >
                        <View style={styles.objectiveCardMain}>
                          <Text style={styles.settingsItemEmoji}>{objective.emoji}</Text>
                          <View style={styles.objectiveTextBlock}>
                            <Text style={styles.settingsItemText}>{objective.label}</Text>
                            <Text style={styles.objectiveMeta}>
                              {categoryOption?.emoji} {categoryOption?.label}
                            </Text>
                          </View>
                        </View>
                        <View style={[styles.objectiveToggleBadge, objective.isActive && styles.objectiveToggleBadgeActive]}>
                          <Text style={[styles.objectiveToggleText, objective.isActive && styles.objectiveToggleTextActive]}>
                            {objective.isActive ? "Ativo" : "Ativar"}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.settingsSubheader, { marginTop: 20 }]}>Objetivos personalizados</Text>
                {customObjectives.length === 0 ? (
                  <View style={styles.settingsEmptyMini}>
                    <Text style={styles.settingsEmptyHintSmall}>Cria um objetivo para o associar a sono, alimentação ou uso livre</Text>
                  </View>
                ) : (
                  <View style={styles.settingsList}>
                    {customObjectives.map((objective) => {
                      const categoryOption = OBJECTIVE_CATEGORY_OPTIONS.find((option) => option.key === objective.cardCategory);
                      return (
                        <View key={objective.id} style={styles.settingsListItem}>
                          <TouchableOpacity
                            style={styles.objectiveRowButton}
                            activeOpacity={0.8}
                            onPress={() => {
                              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              toggleObjective(objective.id);
                            }}
                          >
                            <View style={styles.settingsListItemContent}>
                              <Text style={styles.settingsItemEmoji}>{objective.emoji}</Text>
                              <View style={styles.objectiveTextBlock}>
                                <Text style={styles.settingsItemText}>{objective.label}</Text>
                                <Text style={styles.objectiveMeta}>
                                  {categoryOption?.emoji} {categoryOption?.label}
                                </Text>
                              </View>
                            </View>
                            <View style={[styles.objectiveToggleBadge, objective.isActive && styles.objectiveToggleBadgeActive]}>
                              <Text style={[styles.objectiveToggleText, objective.isActive && styles.objectiveToggleTextActive]}>
                                {objective.isActive ? "Ativo" : "Pausado"}
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => {
                              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              removeObjective(objective.id);
                            }}
                            hitSlop={8}
                          >
                            <Trash2 size={16} color={theme.error} />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}

            {settingsCategory && settingsCategory !== "objectives" && (
              <View style={styles.addItemSection}>
                <Text style={styles.addItemLabel}>
                  {settingsCategory === "contacts" ? "Adicionar contacto" :
                   settingsCategory === "locations" ? "Adicionar local" :
                   settingsCategory === "habits" ? "Adicionar hábito" :
                   "Adicionar emoção"}
                </Text>
                <View style={styles.addItemRow}>
                  {(settingsCategory === "habits" || settingsCategory === "emotions") && (
                    <TouchableOpacity
                      style={styles.emojiPickerBtn}
                      onPress={() => setShowEmojiPicker(!showEmojiPicker)}
                    >
                      <Text style={styles.emojiPickerBtnText}>
                        {newItemEmoji || "😀"}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TextInput
                    style={styles.addItemInput}
                    placeholder={
                      settingsCategory === "contacts" ? "Nome do contacto..." :
                      settingsCategory === "locations" ? "Nome do local..." :
                      settingsCategory === "habits" ? "Nome do hábito..." :
                      "Nome da emoção..."
                    }
                    placeholderTextColor={theme.taupeLight}
                    value={newItemInput}
                    onChangeText={setNewItemInput}
                    onSubmitEditing={handleAddSettingsItem}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    style={[
                      styles.addItemBtn,
                      !newItemInput.trim() && styles.addItemBtnDisabled,
                    ]}
                    onPress={handleAddSettingsItem}
                    disabled={!newItemInput.trim()}
                  >
                    <Plus size={18} color={theme.white} />
                  </TouchableOpacity>
                </View>
                {showEmojiPicker && (settingsCategory === "habits" || settingsCategory === "emotions") && (
                  <View style={styles.emojiPickerGrid}>
                    {(settingsCategory === "habits" ? HABIT_EMOJIS : EMOTION_EMOJIS).map((emoji) => (
                      <TouchableOpacity
                        key={emoji}
                        style={[
                          styles.emojiPickerItem,
                          newItemEmoji === emoji && styles.emojiPickerItemSelected,
                        ]}
                        onPress={() => {
                          setNewItemEmoji(emoji);
                          setShowEmojiPicker(false);
                          void Haptics.selectionAsync();
                        }}
                      >
                        <Text style={styles.emojiPickerItemText}>{emoji}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

            {settingsCategory === "objectives" && (
              <View style={styles.addItemSection}>
                <Text style={styles.addItemLabel}>Criar objetivo personalizado</Text>
                <View style={styles.addItemRow}>
                  <TouchableOpacity
                    style={styles.emojiPickerBtn}
                    onPress={() => setShowEmojiPicker(!showEmojiPicker)}
                  >
                    <Text style={styles.emojiPickerBtnText}>
                      {newItemEmoji || "🎯"}
                    </Text>
                  </TouchableOpacity>
                  <TextInput
                    style={styles.addItemInput}
                    placeholder="Ex: Jantar antes das 21h"
                    placeholderTextColor={theme.taupeLight}
                    value={newItemInput}
                    onChangeText={setNewItemInput}
                    onSubmitEditing={handleAddSettingsItem}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    style={[
                      styles.addItemBtn,
                      !newItemInput.trim() && styles.addItemBtnDisabled,
                    ]}
                    onPress={handleAddSettingsItem}
                    disabled={!newItemInput.trim()}
                  >
                    <Plus size={18} color={theme.white} />
                  </TouchableOpacity>
                </View>

                <View style={styles.objectiveCategoryRow}>
                  {OBJECTIVE_CATEGORY_OPTIONS.map((option) => {
                    const isActive = newObjectiveCategory === option.key;
                    return (
                      <TouchableOpacity
                        key={option.key}
                        style={[
                          styles.objectiveCategoryChip,
                          isActive && { backgroundColor: option.color, borderColor: option.color },
                        ]}
                        activeOpacity={0.8}
                        onPress={() => {
                          setNewObjectiveCategory(option.key);
                          void Haptics.selectionAsync();
                        }}
                      >
                        <Text style={styles.objectiveCategoryEmoji}>{option.emoji}</Text>
                        <Text style={[styles.objectiveCategoryText, isActive && styles.objectiveCategoryTextActive]}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {showEmojiPicker && (
                  <View style={styles.emojiPickerGrid}>
                    {AVATAR_EMOJIS.map((emoji) => (
                      <TouchableOpacity
                        key={emoji}
                        style={[
                          styles.emojiPickerItem,
                          newItemEmoji === emoji && styles.emojiPickerItemSelected,
                        ]}
                        onPress={() => {
                          setNewItemEmoji(emoji);
                          setShowEmojiPicker(false);
                          void Haptics.selectionAsync();
                        }}
                      >
                        <Text style={styles.emojiPickerItemText}>{emoji}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}
          </ScrollView>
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
              onPress={() => { setPeriod("week"); void Haptics.selectionAsync(); }}
              style={[styles.togglePillSmall, period === "week" && styles.togglePillSmallActive]}
            >
              <Text style={[styles.toggleTextSmall, period === "week" && styles.toggleTextSmallActive]}>
                Semana
              </Text>
            </Pressable>
            <Pressable
              onPress={() => { setPeriod("month"); void Haptics.selectionAsync(); }}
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

  settingsSection: {
    borderRadius: 24,
    backgroundColor: theme.white,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 10,
  },
  settingsSectionHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  settingsSectionTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  settingsSectionDesc: {
    fontSize: 13,
    color: theme.taupe,
    lineHeight: 18,
  },
  settingsGrid: {
    gap: 8,
    marginTop: 4,
  },
  settingsCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: theme.marbleLight,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  settingsCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  settingsCardEmoji: {
    fontSize: 20,
  },
  settingsCardInfo: {
    flex: 1,
    gap: 2,
  },
  settingsCardLabel: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  settingsCardDesc: {
    fontSize: 12,
    color: theme.taupe,
  },
  settingsCardCount: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.warmBrown,
    backgroundColor: theme.cream,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: "hidden" as const,
  },

  settingsModalContainer: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  settingsModalHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.sand,
  },
  settingsCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.cream,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  settingsModalTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  settingsModalScroll: {
    padding: 20,
    gap: 12,
  },
  settingsSubheader: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.darkBrown,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  settingsChipGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
    marginTop: 4,
  },
  settingsChipFixed: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: theme.cream,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  settingsChipEmoji: {
    fontSize: 16,
  },
  settingsChipText: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: theme.darkBrown,
  },
  settingsList: {
    gap: 6,
    marginTop: 4,
  },
  settingsListItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    backgroundColor: theme.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  settingsListItemContent: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    flex: 1,
  },
  settingsItemDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  settingsItemEmoji: {
    fontSize: 18,
  },
  settingsItemText: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: theme.deepBrown,
  },
  settingsEmptyBlock: {
    alignItems: "center" as const,
    paddingVertical: 28,
    gap: 8,
  },
  settingsEmptyText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  settingsEmptyHint: {
    fontSize: 13,
    color: theme.taupe,
    textAlign: "center" as const,
    lineHeight: 19,
    paddingHorizontal: 16,
  },
  settingsEmptyMini: {
    paddingVertical: 16,
    alignItems: "center" as const,
  },
  settingsEmptyHintSmall: {
    fontSize: 13,
    color: theme.taupe,
    fontStyle: "italic" as const,
  },
  activeObjectivesWrap: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
  },
  activeObjectivePill: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    backgroundColor: "#FFF8E7",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: theme.goldLight,
  },
  activeObjectiveEmoji: {
    fontSize: 16,
  },
  activeObjectiveText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  objectivesList: {
    gap: 8,
    marginTop: 4,
  },
  objectiveCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 12,
  },
  objectiveCardActive: {
    borderColor: theme.gold,
    backgroundColor: "#FFF9EF",
  },
  objectiveCardMain: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    flex: 1,
  },
  objectiveTextBlock: {
    flex: 1,
    gap: 2,
  },
  objectiveMeta: {
    fontSize: 12,
    color: theme.taupe,
    fontWeight: "500" as const,
  },
  objectiveToggleBadge: {
    backgroundColor: theme.marbleLight,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  objectiveToggleBadgeActive: {
    backgroundColor: theme.deepBrown,
    borderColor: theme.deepBrown,
  },
  objectiveToggleText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.taupe,
  },
  objectiveToggleTextActive: {
    color: theme.white,
  },
  objectiveRowButton: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    gap: 12,
  },

  addItemSection: {
    marginTop: 16,
    backgroundColor: theme.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 10,
  },
  addItemLabel: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  addItemRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  addItemInput: {
    flex: 1,
    height: 44,
    backgroundColor: theme.marbleLight,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  addItemBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.warmBrown,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  addItemBtnDisabled: {
    opacity: 0.4,
  },
  emojiPickerBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.cream,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  emojiPickerBtnText: {
    fontSize: 22,
  },
  objectiveCategoryRow: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
  },
  objectiveCategoryChip: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    backgroundColor: theme.marbleLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.sand,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  objectiveCategoryEmoji: {
    fontSize: 15,
  },
  objectiveCategoryText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.darkBrown,
  },
  objectiveCategoryTextActive: {
    color: theme.white,
  },
  emojiPickerGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 6,
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.marbleDark,
  },
  emojiPickerItem: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: theme.marbleLight,
  },
  emojiPickerItemSelected: {
    backgroundColor: theme.cream,
    borderWidth: 2,
    borderColor: theme.warmBrown,
  },
  emojiPickerItemText: {
    fontSize: 20,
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
