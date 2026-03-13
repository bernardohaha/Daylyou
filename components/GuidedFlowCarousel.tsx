import React, { useState, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Dimensions,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { X, ChevronRight, Search } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { QUICK_CATEGORIES, EMOTIONS, MULTIMEDIA_TYPES } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { TimelineEntry, TimelineCategory, MultimediaEntry } from "@/types/notebook";
import RatingStars from "@/components/RatingStars";
import EmotionPill from "@/components/EmotionPill";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface GuidedFlowCarouselProps {
  visible: boolean;
  date: string;
  onClose: () => void;
  onComplete: (entries: TimelineEntry[]) => void;
}

interface OmdbSearchResult {
  imdbID: string;
  Title: string;
  Year?: string;
  Poster?: string;
}

interface OmdbSearchResponse {
  Search?: OmdbSearchResult[];
  Response: "True" | "False";
}

const OMDB_API_KEY = process.env.EXPO_PUBLIC_OMDB_API_KEY;

function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export default function GuidedFlowCarousel({
  visible,
  date,
  onClose,
  onComplete,
}: GuidedFlowCarouselProps) {
  const { updateMood, toggleHabit, addMultimedia, addSocial, addTimelineEntry, getOrCreateNotebook } = useNotebooks();
  const scrollRef = useRef<ScrollView>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = QUICK_CATEGORIES.length;

  const [moodEmotions, setMoodEmotions] = useState<string[]>([]);
  const [moodNote, setMoodNote] = useState("");

  const [socialTitle, setSocialTitle] = useState("");
  const [socialDesc, setSocialDesc] = useState("");

  const [localTitle, setLocalTitle] = useState("");

  const [mediaType, setMediaType] = useState<MultimediaEntry["type"]>("movie");
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaRating, setMediaRating] = useState(0);
  const [mediaPosterUrl, setMediaPosterUrl] = useState<string | undefined>(undefined);
  const [searchResults, setSearchResults] = useState<OmdbSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [habitToggles, setHabitToggles] = useState<Record<string, boolean>>({});

  const [activityTitle, setActivityTitle] = useState("");

  const nb = useMemo(() => getOrCreateNotebook(date), [date, getOrCreateNotebook]);

  const progressAnim = useRef(new Animated.Value(0)).current;

  const handleScroll = useCallback((event: { nativeEvent: { contentOffset: { x: number } } }) => {
    const step = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (step !== currentStep) {
      setCurrentStep(step);
      Animated.timing(progressAnim, { toValue: step, duration: 200, useNativeDriver: false }).start();
    }
  }, [currentStep, progressAnim]);

  const goToNext = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      scrollRef.current?.scrollTo({ x: (currentStep + 1) * SCREEN_WIDTH, animated: true });
    }
  }, [currentStep, totalSteps]);

  const handleMoodToggle = useCallback((label: string) => {
    setMoodEmotions((prev) =>
      prev.includes(label) ? prev.filter((e) => e !== label) : [...prev, label]
    );
  }, []);

  const handleHabitToggle = useCallback((habitId: string) => {
    setHabitToggles((prev) => ({ ...prev, [habitId]: !prev[habitId] }));
  }, []);

  const searchOmdb = useCallback(async (query: string) => {
    if (!OMDB_API_KEY || query.trim().length < 2) return;
    setIsSearching(true);
    try {
      const omdbType = mediaType === "movie" ? "movie" : mediaType === "series" ? "series" : null;
      if (!omdbType) { setIsSearching(false); return; }
      const params = new URLSearchParams({ apikey: OMDB_API_KEY, s: query.trim(), type: omdbType, page: "1" });
      const res = await fetch(`https://www.omdbapi.com/?${params.toString()}`);
      const data = (await res.json()) as OmdbSearchResponse;
      if (data.Response === "True" && data.Search) {
        setSearchResults(data.Search.slice(0, 4));
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    } catch (err) {
      console.error("[GuidedFlow] OMDb error:", err);
    } finally {
      setIsSearching(false);
    }
  }, [mediaType]);

  const handleMediaTitleChange = useCallback((text: string) => {
    setMediaTitle(text);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (text.trim().length >= 2 && (mediaType === "movie" || mediaType === "series")) {
      searchTimeout.current = setTimeout(() => searchOmdb(text), 500);
    } else {
      setSearchResults([]);
      setShowResults(false);
    }
  }, [searchOmdb, mediaType]);

  const handleSelectResult = useCallback((result: OmdbSearchResult) => {
    setMediaTitle(result.Title);
    const poster = result.Poster && result.Poster !== "N/A" ? result.Poster : undefined;
    setMediaPosterUrl(poster);
    setShowResults(false);
    setSearchResults([]);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const resetAll = useCallback(() => {
    setCurrentStep(0);
    setMoodEmotions([]);
    setMoodNote("");
    setSocialTitle("");
    setSocialDesc("");
    setLocalTitle("");
    setMediaType("movie");
    setMediaTitle("");
    setMediaRating(0);
    setMediaPosterUrl(undefined);
    setSearchResults([]);
    setShowResults(false);
    setHabitToggles({});
    setActivityTitle("");
    progressAnim.setValue(0);
  }, [progressAnim]);

  const handleClose = useCallback(() => {
    resetAll();
    onClose();
  }, [resetAll, onClose]);

  const handleFinish = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const entries: TimelineEntry[] = [];
    const now = getCurrentTime();

    if (moodEmotions.length > 0) {
      updateMood(date, { emotions: moodEmotions, note: moodNote.trim() || undefined });
      entries.push({ id: `g_mood_${Date.now()}`, category: "mood" as TimelineCategory, time: now, title: moodEmotions.slice(0, 3).join(", "), emoji: "🌙" });
    }

    if (socialTitle.trim()) {
      addSocial(date, { id: Date.now().toString(), title: socialTitle.trim(), description: socialDesc.trim(), photos: [] });
      entries.push({ id: `g_social_${Date.now()}`, category: "social" as TimelineCategory, time: now, title: socialTitle.trim(), emoji: "👥" });
    }

    if (localTitle.trim()) {
      entries.push({ id: `g_local_${Date.now()}`, category: "local" as TimelineCategory, time: now, title: localTitle.trim(), emoji: "📍" });
    }

    if (mediaTitle.trim()) {
      const mediaEntry: MultimediaEntry = {
        id: Date.now().toString(),
        type: mediaType,
        title: mediaTitle.trim(),
        posterUrl: mediaPosterUrl,
        rating: mediaRating,
      };
      addMultimedia(date, mediaEntry);
      entries.push({ id: `g_media_${Date.now()}`, category: "media" as TimelineCategory, time: now, title: mediaTitle.trim(), emoji: "🎬" });
    }

    const toggled = Object.entries(habitToggles).filter(([, v]) => v).map(([k]) => k);
    if (toggled.length > 0) {
      toggled.forEach((hId) => toggleHabit(date, hId));
      entries.push({ id: `g_habits_${Date.now()}`, category: "habits" as TimelineCategory, time: now, title: `${toggled.length} hábito${toggled.length > 1 ? "s" : ""}`, emoji: "⚡" });
    }

    if (activityTitle.trim()) {
      entries.push({ id: `g_activities_${Date.now()}`, category: "activities" as TimelineCategory, time: now, title: activityTitle.trim(), emoji: "🎯" });
    }

    entries.forEach((e) => addTimelineEntry(date, e));
    onComplete(entries);
    resetAll();
    onClose();
  }, [
    date, moodEmotions, moodNote, socialTitle, socialDesc, localTitle,
    mediaType, mediaTitle, mediaRating, mediaPosterUrl, habitToggles, activityTitle,
    updateMood, addSocial, addMultimedia, toggleHabit, addTimelineEntry,
    onComplete, resetAll, onClose,
  ]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, totalSteps - 1],
    outputRange: ["16%", "100%"],
  });

  const renderStep = (cat: typeof QUICK_CATEGORIES[number], index: number) => {
    return (
      <View key={cat.key} style={[styles.stepContainer, { width: SCREEN_WIDTH }]}>
        <ScrollView
          contentContainerStyle={styles.stepContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.stepHeader, { backgroundColor: cat.colorLight }]}>
            <Text style={styles.stepEmoji}>{cat.emoji}</Text>
            <Text style={[styles.stepTitle, { color: cat.color }]}>{cat.label}</Text>
            <Text style={styles.stepSubtitle}>
              {index + 1} de {totalSteps}
            </Text>
          </View>

          <View style={styles.stepBody}>
            {cat.key === "mood" && (
              <>
                <Text style={styles.stepLabel}>Como te sentes?</Text>
                <View style={styles.emotionGrid}>
                  {EMOTIONS.slice(0, 12).map((e) => (
                    <EmotionPill
                      key={e.label}
                      label={e.label}
                      emoji={e.emoji}
                      selected={moodEmotions.includes(e.label)}
                      onToggle={handleMoodToggle}
                    />
                  ))}
                </View>
                <TextInput
                  style={styles.stepInput}
                  value={moodNote}
                  onChangeText={setMoodNote}
                  placeholder="Nota rápida (opcional)..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                />
              </>
            )}

            {cat.key === "social" && (
              <>
                <Text style={styles.stepLabel}>Momento social</Text>
                <TextInput
                  style={styles.stepInput}
                  value={socialTitle}
                  onChangeText={setSocialTitle}
                  placeholder="Ex: Café com amigos"
                  placeholderTextColor={theme.taupeLight}
                />
                <TextInput
                  style={[styles.stepInput, styles.stepTextArea]}
                  value={socialDesc}
                  onChangeText={setSocialDesc}
                  placeholder="Como foi..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
              </>
            )}

            {cat.key === "local" && (
              <>
                <Text style={styles.stepLabel}>Foste a algum sítio novo?</Text>
                <TextInput
                  style={styles.stepInput}
                  value={localTitle}
                  onChangeText={setLocalTitle}
                  placeholder="Ex: Restaurante novo, Parque..."
                  placeholderTextColor={theme.taupeLight}
                />
              </>
            )}

            {cat.key === "media" && (
              <>
                <Text style={styles.stepLabel}>O que viste/ouviste?</Text>
                <View style={styles.mediaTypeRow}>
                  {MULTIMEDIA_TYPES.map((t) => (
                    <TouchableOpacity
                      key={t.key}
                      style={[styles.mediaTypeChip, mediaType === t.key && { backgroundColor: cat.color, borderColor: cat.color }]}
                      onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setMediaType(t.key); setSearchResults([]); setShowResults(false); }}
                    >
                      <Text style={styles.mediaTypeEmoji}>{t.icon}</Text>
                      <Text style={[styles.mediaTypeLabel, mediaType === t.key && styles.mediaTypeLabelActive]}>{t.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.searchRow}>
                  <Search size={16} color={theme.taupe} />
                  <TextInput
                    style={styles.searchInput}
                    value={mediaTitle}
                    onChangeText={handleMediaTitleChange}
                    placeholder="Procurar título..."
                    placeholderTextColor={theme.taupeLight}
                  />
                  {isSearching && <ActivityIndicator size="small" color={cat.color} />}
                </View>
                {showResults && searchResults.length > 0 && (
                  <View style={styles.searchResultsList}>
                    {searchResults.map((r) => (
                      <TouchableOpacity key={r.imdbID} style={styles.searchResultItem} onPress={() => handleSelectResult(r)}>
                        {r.Poster && r.Poster !== "N/A" ? (
                          <Image source={{ uri: r.Poster }} style={styles.searchPoster} contentFit="cover" />
                        ) : (
                          <View style={styles.searchPosterPlaceholder}><Text>🎬</Text></View>
                        )}
                        <View style={styles.searchResultInfo}>
                          <Text style={styles.searchResultTitle} numberOfLines={1}>{r.Title}</Text>
                          <Text style={styles.searchResultYear}>{r.Year ?? ""}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {mediaPosterUrl && (
                  <View style={styles.posterRow}>
                    <Image source={{ uri: mediaPosterUrl }} style={styles.posterThumb} contentFit="cover" />
                    <Text style={styles.posterLabel} numberOfLines={1}>{mediaTitle}</Text>
                  </View>
                )}
                <View style={styles.ratingRow}>
                  <Text style={styles.ratingLabel}>Nota</Text>
                  <RatingStars rating={mediaRating} onRate={setMediaRating} size={26} />
                </View>
              </>
            )}

            {cat.key === "habits" && (
              <>
                <Text style={styles.stepLabel}>O que completaste hoje?</Text>
                <View style={styles.habitsGrid}>
                  {nb.habits.map((h) => {
                    const isOn = habitToggles[h.id] ?? h.completed;
                    return (
                      <TouchableOpacity
                        key={h.id}
                        style={[styles.habitChip, isOn && { backgroundColor: cat.color, borderColor: cat.color }]}
                        onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleHabitToggle(h.id); }}
                      >
                        <Text style={styles.habitEmoji}>{h.icon}</Text>
                        <Text style={[styles.habitLabel, isOn && styles.habitLabelActive]}>{h.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {cat.key === "activities" && (
              <>
                <Text style={styles.stepLabel}>Alguma atividade especial?</Text>
                <TextInput
                  style={styles.stepInput}
                  value={activityTitle}
                  onChangeText={setActivityTitle}
                  placeholder="Ex: Corrida, Yoga, Leitura..."
                  placeholderTextColor={theme.taupeLight}
                />
              </>
            )}
          </View>
        </ScrollView>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.closeBtn} onPress={handleClose} testID="close-guided">
            <X size={20} color={theme.deepBrown} />
          </TouchableOpacity>
          <View style={styles.progressBar}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
          {currentStep < totalSteps - 1 ? (
            <TouchableOpacity style={styles.skipBtn} onPress={goToNext}>
              <Text style={styles.skipText}>Saltar</Text>
              <ChevronRight size={16} color={theme.taupe} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.finishBtn} onPress={handleFinish} testID="finish-guided">
              <Text style={styles.finishText}>Concluir</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
        >
          {QUICK_CATEGORIES.map((cat, idx) => renderStep(cat, idx))}
        </ScrollView>

        <View style={styles.dotsRow}>
          {QUICK_CATEGORIES.map((cat, idx) => (
            <View
              key={cat.key}
              style={[
                styles.dot,
                idx === currentStep && { backgroundColor: QUICK_CATEGORIES[currentStep].color, width: 20 },
              ]}
            />
          ))}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: theme.sand,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: 6,
    backgroundColor: theme.warmBrown,
    borderRadius: 3,
  },
  skipBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  skipText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  finishBtn: {
    backgroundColor: theme.warmBrown,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  finishText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.white,
  },
  stepContainer: {
    flex: 1,
  },
  stepContent: {
    paddingBottom: 40,
  },
  stepHeader: {
    alignItems: "center",
    paddingVertical: 28,
    marginHorizontal: 20,
    borderRadius: 24,
    marginBottom: 20,
    gap: 6,
  },
  stepEmoji: {
    fontSize: 40,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "800" as const,
  },
  stepSubtitle: {
    fontSize: 12,
    color: theme.taupe,
    fontWeight: "600" as const,
  },
  stepBody: {
    paddingHorizontal: 20,
    gap: 14,
  },
  stepLabel: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  stepInput: {
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  stepTextArea: {
    minHeight: 80,
  },
  emotionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  mediaTypeRow: {
    flexDirection: "row",
    gap: 8,
  },
  mediaTypeChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
    gap: 2,
  },
  mediaTypeEmoji: {
    fontSize: 18,
  },
  mediaTypeLabel: {
    fontSize: 10,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  mediaTypeLabelActive: {
    color: theme.white,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: theme.deepBrown,
  },
  searchResultsList: {
    backgroundColor: theme.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.sand,
    overflow: "hidden",
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.marbleDark,
  },
  searchPoster: {
    width: 34,
    height: 48,
    borderRadius: 6,
  },
  searchPosterPlaceholder: {
    width: 34,
    height: 48,
    borderRadius: 6,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  searchResultInfo: {
    flex: 1,
  },
  searchResultTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  searchResultYear: {
    fontSize: 12,
    color: theme.taupe,
  },
  posterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.cream,
    borderRadius: 14,
    padding: 10,
  },
  posterThumb: {
    width: 40,
    height: 56,
    borderRadius: 6,
  },
  posterLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  ratingLabel: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  habitsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  habitChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
    gap: 6,
  },
  habitEmoji: {
    fontSize: 16,
  },
  habitLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  habitLabelActive: {
    color: theme.white,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    paddingBottom: 40,
    paddingTop: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.sandDark,
  },
});
