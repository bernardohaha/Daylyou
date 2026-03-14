import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import { X, Clock, Search, ChevronDown, ChevronUp, Trash2 } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { QUICK_CATEGORIES, EMOTIONS, MULTIMEDIA_TYPES, MULTIMEDIA_PARAMS, CONVERSATIONAL_LABELS, DAY_BLOCK_CONFIG } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { TimelineCategory, TimelineEntry, MultimediaEntry, DayPart } from "@/types/notebook";
import { getPeopleFromDay, getLocationsFromDay } from "@/utils/dayContext";
import RatingStars from "@/components/RatingStars";
import EmotionPill from "@/components/EmotionPill";

interface QuickRegistrationModalProps {
  visible: boolean;
  category: TimelineCategory | null;
  date: string;
  existingEntry?: TimelineEntry | null;
  onClose: () => void;
  onSaved: (entry: TimelineEntry) => void;
}

interface OmdbSearchResult {
  imdbID: string;
  Title: string;
  Year?: string;
  Poster?: string;
  Type?: string;
}

interface OmdbSearchResponse {
  Search?: OmdbSearchResult[];
  Response: "True" | "False";
  Error?: string;
}

const OMDB_API_KEY = process.env.EXPO_PUBLIC_OMDB_API_KEY;

function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function getDefaultDayPart(): DayPart {
  const h = new Date().getHours();
  if (h >= 5 && h < 13) return "morning";
  if (h >= 13 && h < 21) return "afternoon";
  return "night";
}

const DAY_PARTS: { key: DayPart; label: string; emoji: string }[] = [
  { key: "morning", label: DAY_BLOCK_CONFIG.morning.label, emoji: DAY_BLOCK_CONFIG.morning.emoji },
  { key: "afternoon", label: DAY_BLOCK_CONFIG.afternoon.label, emoji: DAY_BLOCK_CONFIG.afternoon.emoji },
  { key: "night", label: DAY_BLOCK_CONFIG.night.label, emoji: DAY_BLOCK_CONFIG.night.emoji },
];

export default function QuickRegistrationModal({
  visible,
  category,
  date,
  existingEntry,
  onClose,
  onSaved,
}: QuickRegistrationModalProps) {
  const {
    addTimelineEntry, updateTimelineEntry, deleteTimelineEntry,
    updateMood, toggleHabit, addMultimedia, addSocial, getOrCreateNotebook,
  } = useNotebooks();
  const slideAnim = useRef(new Animated.Value(0)).current;

  const isEditing = !!existingEntry;

  const [deepMode, setDeepMode] = useState(false);
  const [time, setTime] = useState(getCurrentTime());
  const [endTime, setEndTime] = useState("");
  const [selectedDayPart, setSelectedDayPart] = useState<DayPart>(getDefaultDayPart());
  const [useExactTime, setUseExactTime] = useState(false);

  const [moodEmotions, setMoodEmotions] = useState<string[]>([]);
  const [moodNote, setMoodNote] = useState("");

  const [socialTitle, setSocialTitle] = useState("");
  const [socialDesc, setSocialDesc] = useState("");
  const [socialLocation, setSocialLocation] = useState("");

  const [localTitle, setLocalTitle] = useState("");
  const [localDesc, setLocalDesc] = useState("");

  const [mediaType, setMediaType] = useState<MultimediaEntry["type"]>("movie");
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaRating, setMediaRating] = useState(0);
  const [mediaWithWho, setMediaWithWho] = useState("");
  const [mediaWhere, setMediaWhere] = useState("");
  const [mediaNote, setMediaNote] = useState("");
  const [mediaParamRatings, setMediaParamRatings] = useState<Record<string, number>>({});
  const [mediaPosterUrl, setMediaPosterUrl] = useState<string | undefined>(undefined);
  const [searchResults, setSearchResults] = useState<OmdbSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [habitToggles, setHabitToggles] = useState<Record<string, boolean>>({});

  const [activityTitle, setActivityTitle] = useState("");
  const [activityDesc, setActivityDesc] = useState("");

  const catInfo = useMemo(
    () => QUICK_CATEGORIES.find((c) => c.key === category),
    [category]
  );

  const nb = useMemo(() => getOrCreateNotebook(date), [date, getOrCreateNotebook]);

  const dayPeople = useMemo(() => getPeopleFromDay(nb), [nb]);
  const dayLocations = useMemo(() => getLocationsFromDay(nb), [nb]);

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(0);
      Animated.spring(slideAnim, { toValue: 1, useNativeDriver: true, tension: 65, friction: 11 }).start();

      if (existingEntry) {
        console.log("[QuickModal] Editing entry:", existingEntry.id);
        setTime(existingEntry.time || "");
        setEndTime(existingEntry.endTime || "");
        setSelectedDayPart(existingEntry.dayPart || getDefaultDayPart());
        setUseExactTime(!!existingEntry.time && existingEntry.time.length > 0);

        switch (existingEntry.category) {
          case "mood":
            setMoodEmotions(existingEntry.title.split(", "));
            setMoodNote(existingEntry.subtitle || "");
            break;
          case "social":
            setSocialTitle(existingEntry.title);
            setSocialDesc(existingEntry.subtitle || "");
            break;
          case "local":
            setLocalTitle(existingEntry.title);
            setLocalDesc(existingEntry.subtitle || "");
            break;
          case "media":
            setMediaTitle(existingEntry.title);
            break;
          case "activities":
            setActivityTitle(existingEntry.title);
            setActivityDesc(existingEntry.subtitle || "");
            break;
        }
      } else {
        setTime(getCurrentTime());
        setSelectedDayPart(getDefaultDayPart());
        setUseExactTime(false);
      }
    }
  }, [visible, existingEntry, slideAnim]);

  const resetAllFields = useCallback(() => {
    setDeepMode(false);
    setTime(getCurrentTime());
    setEndTime("");
    setSelectedDayPart(getDefaultDayPart());
    setUseExactTime(false);
    setMoodEmotions([]);
    setMoodNote("");
    setSocialTitle("");
    setSocialDesc("");
    setSocialLocation("");
    setLocalTitle("");
    setLocalDesc("");
    setMediaType("movie");
    setMediaTitle("");
    setMediaRating(0);
    setMediaWithWho("");
    setMediaWhere("");
    setMediaNote("");
    setMediaParamRatings({});
    setMediaPosterUrl(undefined);
    setSearchResults([]);
    setShowResults(false);
    setHabitToggles({});
    setActivityTitle("");
    setActivityDesc("");
  }, []);

  const handleClose = useCallback(() => {
    resetAllFields();
    onClose();
  }, [onClose, resetAllFields]);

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
        setSearchResults(data.Search.slice(0, 5));
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    } catch (err) {
      console.error("[QuickModal] OMDb error:", err);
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

  const handleMoodToggle = useCallback((label: string) => {
    setMoodEmotions((prev) =>
      prev.includes(label) ? prev.filter((e) => e !== label) : [...prev, label]
    );
  }, []);

  const handleHabitToggle = useCallback((habitId: string) => {
    setHabitToggles((prev) => ({ ...prev, [habitId]: !prev[habitId] }));
  }, []);

  const handleDelete = useCallback(() => {
    if (!existingEntry) return;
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
            deleteTimelineEntry(date, existingEntry.id);
            resetAllFields();
            onClose();
          },
        },
      ]
    );
  }, [existingEntry, date, deleteTimelineEntry, resetAllFields, onClose]);

  const addContextPerson = useCallback((person: string) => {
    if (category === "social") {
      setSocialTitle((prev) => prev ? `${prev}, ${person}` : person);
    } else if (category === "media") {
      setMediaWithWho((prev) => prev ? `${prev}, ${person}` : person);
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [category]);

  const addContextLocation = useCallback((location: string) => {
    if (category === "social") {
      setSocialLocation(location);
    } else if (category === "media") {
      setMediaWhere(location);
    } else if (category === "local") {
      setLocalTitle(location);
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [category]);

  const canSave = useMemo(() => {
    switch (category) {
      case "mood": return moodEmotions.length > 0;
      case "social": return socialTitle.trim().length > 0;
      case "local": return localTitle.trim().length > 0;
      case "media": return mediaTitle.trim().length > 0;
      case "habits": return Object.values(habitToggles).some(Boolean);
      case "activities": return activityTitle.trim().length > 0;
      default: return false;
    }
  }, [category, moodEmotions, socialTitle, localTitle, mediaTitle, habitToggles, activityTitle]);

  const handleSave = useCallback(() => {
    if (!category || !canSave) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let title = "";
    let subtitle: string | undefined;
    let emoji: string | undefined = catInfo?.emoji;

    switch (category) {
      case "mood": {
        const emotionLabels = moodEmotions.slice(0, 3).join(", ");
        title = emotionLabels;
        subtitle = moodNote.trim() || undefined;
        updateMood(date, { emotions: moodEmotions, note: moodNote.trim() || undefined });
        break;
      }
      case "social": {
        title = socialTitle.trim();
        subtitle = socialLocation.trim() || socialDesc.trim() || undefined;
        addSocial(date, {
          id: Date.now().toString(),
          title: socialTitle.trim(),
          description: socialDesc.trim(),
          location: socialLocation.trim() || undefined,
          photos: [],
        });
        break;
      }
      case "local": {
        title = localTitle.trim();
        subtitle = localDesc.trim() || undefined;
        break;
      }
      case "media": {
        title = mediaTitle.trim();
        subtitle = mediaRating > 0 ? `${"★".repeat(mediaRating)}${"☆".repeat(5 - mediaRating)}` : undefined;
        const mediaEntry: MultimediaEntry = {
          id: Date.now().toString(),
          type: mediaType,
          title: mediaTitle.trim(),
          posterUrl: mediaPosterUrl,
          withWho: mediaWithWho.trim() || undefined,
          where: mediaWhere.trim() || undefined,
          rating: mediaRating,
          ratings: Object.keys(mediaParamRatings).length > 0 ? {
            acting: mediaParamRatings.acting,
            artDirection: mediaParamRatings.artDirection,
            plotTwist: mediaParamRatings.plotTwist,
            narrative: mediaParamRatings.narrative,
            soundtrack: mediaParamRatings.soundtrack,
          } : undefined,
          note: mediaNote.trim() || undefined,
        };
        addMultimedia(date, mediaEntry);
        break;
      }
      case "habits": {
        const toggled = Object.entries(habitToggles).filter(([, v]) => v).map(([k]) => k);
        toggled.forEach((hId) => toggleHabit(date, hId));
        title = `${toggled.length} hábito${toggled.length > 1 ? "s" : ""}`;
        break;
      }
      case "activities": {
        title = activityTitle.trim();
        subtitle = activityDesc.trim() || undefined;
        break;
      }
    }

    const entryTime = useExactTime ? time : "";
    const entryEndTime = useExactTime && endTime.trim() ? endTime.trim() : undefined;
    const entryDayPart = selectedDayPart;

    if (isEditing && existingEntry) {
      updateTimelineEntry(date, existingEntry.id, {
        category,
        time: entryTime,
        endTime: entryEndTime,
        dayPart: entryDayPart,
        title,
        subtitle,
        emoji,
      });
      onSaved({ ...existingEntry, category, time: entryTime, endTime: entryEndTime, dayPart: entryDayPart, title, subtitle, emoji });
    } else {
      const entry: TimelineEntry = {
        id: Date.now().toString(),
        category,
        time: entryTime,
        endTime: entryEndTime,
        dayPart: entryDayPart,
        title,
        subtitle,
        emoji,
      };
      addTimelineEntry(date, entry);
      onSaved(entry);
    }

    resetAllFields();
    onClose();
  }, [
    category, canSave, catInfo, time, endTime, useExactTime, selectedDayPart, date,
    isEditing, existingEntry,
    moodEmotions, moodNote,
    socialTitle, socialDesc, socialLocation,
    localTitle, localDesc,
    mediaType, mediaTitle, mediaRating, mediaWithWho, mediaWhere, mediaNote, mediaParamRatings, mediaPosterUrl,
    habitToggles,
    activityTitle, activityDesc,
    updateMood, addSocial, addMultimedia, toggleHabit,
    addTimelineEntry, updateTimelineEntry,
    onSaved, onClose, resetAllFields,
  ]);

  const showContextChips = category === "social" || category === "media" || category === "local";

  const renderContextChips = () => {
    if (!showContextChips) return null;
    const showPeople = category === "social" || category === "media";
    const showLocations = category === "social" || category === "media" || category === "local";

    return (
      <View style={styles.contextSection}>
        {showPeople && dayPeople.length > 0 && (
          <View style={styles.contextRow}>
            <Text style={styles.contextLabel}>De hoje:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contextChipsRow}>
              {dayPeople.map((p) => (
                <TouchableOpacity key={p} style={styles.contextChip} onPress={() => addContextPerson(p)}>
                  <Text style={styles.contextChipText}>👤 {p}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        {showLocations && dayLocations.length > 0 && (
          <View style={styles.contextRow}>
            <Text style={styles.contextLabel}>Locais:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contextChipsRow}>
              {dayLocations.map((l) => (
                <TouchableOpacity key={l} style={styles.contextChip} onPress={() => addContextLocation(l)}>
                  <Text style={styles.contextChipText}>📍 {l}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  const renderDayPartToggle = () => (
    <View style={styles.dayPartSection}>
      <View style={styles.dayPartToggleRow}>
        {DAY_PARTS.map((dp) => {
          const isActive = selectedDayPart === dp.key;
          const blockCfg = DAY_BLOCK_CONFIG[dp.key];
          return (
            <TouchableOpacity
              key={dp.key}
              style={[
                styles.dayPartChip,
                isActive && { backgroundColor: blockCfg.accent, borderColor: blockCfg.accent },
              ]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedDayPart(dp.key);
              }}
            >
              <Text style={styles.dayPartEmoji}>{dp.emoji}</Text>
              <Text style={[styles.dayPartLabel, isActive && styles.dayPartLabelActive]}>{dp.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.exactTimeToggle}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setUseExactTime(!useExactTime);
          if (!useExactTime) setTime(getCurrentTime());
        }}
      >
        <Clock size={14} color={useExactTime ? catInfo?.color ?? theme.warmBrown : theme.taupe} />
        <Text style={[styles.exactTimeToggleText, useExactTime && { color: catInfo?.color ?? theme.warmBrown }]}>
          {useExactTime ? "Hora exata" : "Adicionar hora exata"}
        </Text>
      </TouchableOpacity>

      {useExactTime && (
        <View style={styles.timeFieldsRow}>
          <View style={styles.timeFieldWrap}>
            <Text style={styles.timeFieldLabel}>Início</Text>
            <View style={styles.timeRow}>
              <Clock size={14} color={theme.taupe} />
              <TextInput
                style={styles.timeInput}
                value={time}
                onChangeText={setTime}
                placeholder="HH:MM"
                placeholderTextColor={theme.taupeLight}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                testID="quick-time-input"
              />
            </View>
          </View>
          <View style={styles.timeFieldWrap}>
            <Text style={styles.timeFieldLabel}>Fim (opcional)</Text>
            <View style={styles.timeRow}>
              <Clock size={14} color={theme.taupe} />
              <TextInput
                style={styles.timeInput}
                value={endTime}
                onChangeText={setEndTime}
                placeholder="HH:MM"
                placeholderTextColor={theme.taupeLight}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                testID="quick-endtime-input"
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );

  const renderContent = () => {
    switch (category) {
      case "mood":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Como te sentiste?</Text>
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
            {deepMode && (
              <View style={styles.deepFields}>
                <Text style={styles.formLabel}>Nota</Text>
                <TextInput
                  style={styles.textArea}
                  value={moodNote}
                  onChangeText={setMoodNote}
                  placeholder="O que causou estas emoções..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            )}
          </View>
        );

      case "social":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Com quem estiveste?</Text>
            {renderContextChips()}
            <TextInput
              style={styles.input}
              value={socialTitle}
              onChangeText={setSocialTitle}
              placeholder="Ex: João, Maria..."
              placeholderTextColor={theme.taupeLight}
              testID="quick-social-title"
            />
            {deepMode && (
              <View style={styles.deepFields}>
                <TextInput
                  style={styles.textArea}
                  value={socialDesc}
                  onChangeText={setSocialDesc}
                  placeholder="Como foi..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
                <TextInput
                  style={styles.input}
                  value={socialLocation}
                  onChangeText={setSocialLocation}
                  placeholder="Onde?"
                  placeholderTextColor={theme.taupeLight}
                />
              </View>
            )}
          </View>
        );

      case "local":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Onde foste?</Text>
            {renderContextChips()}
            <TextInput
              style={styles.input}
              value={localTitle}
              onChangeText={setLocalTitle}
              placeholder="Ex: Café novo no centro"
              placeholderTextColor={theme.taupeLight}
              testID="quick-local-title"
            />
            {deepMode && (
              <View style={styles.deepFields}>
                <TextInput
                  style={styles.textArea}
                  value={localDesc}
                  onChangeText={setLocalDesc}
                  placeholder="Descreve o local..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            )}
          </View>
        );

      case "media":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>O que viste/ouviste/leste?</Text>
            <View style={styles.mediaTypeRow}>
              {MULTIMEDIA_TYPES.map((t) => (
                <TouchableOpacity
                  key={t.key}
                  style={[styles.mediaTypeChip, mediaType === t.key && { backgroundColor: catInfo?.color ?? theme.warmBrown, borderColor: catInfo?.color ?? theme.warmBrown }]}
                  onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setMediaType(t.key); setMediaPosterUrl(undefined); setSearchResults([]); setShowResults(false); }}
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
                testID="quick-media-title"
              />
              {isSearching && <ActivityIndicator size="small" color={catInfo?.color ?? theme.warmBrown} />}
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
              <View style={styles.posterPreviewRow}>
                <Image source={{ uri: mediaPosterUrl }} style={styles.posterPreview} contentFit="cover" />
                <Text style={styles.posterTitle} numberOfLines={2}>{mediaTitle}</Text>
              </View>
            )}
            <View style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>Nota</Text>
              <RatingStars rating={mediaRating} onRate={setMediaRating} size={26} />
            </View>
            {deepMode && (
              <View style={styles.deepFields}>
                {renderContextChips()}
                <View style={styles.halfRow}>
                  <TextInput style={[styles.input, styles.halfInput]} value={mediaWithWho} onChangeText={setMediaWithWho} placeholder="Com quem" placeholderTextColor={theme.taupeLight} />
                  <TextInput style={[styles.input, styles.halfInput]} value={mediaWhere} onChangeText={setMediaWhere} placeholder="Onde" placeholderTextColor={theme.taupeLight} />
                </View>
                <Text style={styles.deepLabel}>Avaliação detalhada</Text>
                {MULTIMEDIA_PARAMS.map((p) => (
                  <View key={p.key} style={styles.paramRow}>
                    <Text style={styles.paramLabel}>{p.label}</Text>
                    <RatingStars rating={mediaParamRatings[p.key] || 0} onRate={(v) => setMediaParamRatings((prev) => ({ ...prev, [p.key]: v }))} size={16} />
                  </View>
                ))}
                <TextInput
                  style={styles.textArea}
                  value={mediaNote}
                  onChangeText={setMediaNote}
                  placeholder="Notas adicionais..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            )}
          </View>
        );

      case "habits":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>O que completaste?</Text>
            <View style={styles.habitsGrid}>
              {nb.habits.slice(0, deepMode ? nb.habits.length : 8).map((h) => {
                const isOn = habitToggles[h.id] ?? h.completed;
                return (
                  <TouchableOpacity
                    key={h.id}
                    style={[styles.habitChip, isOn && { backgroundColor: catInfo?.color ?? theme.success, borderColor: catInfo?.color ?? theme.success }]}
                    onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleHabitToggle(h.id); }}
                  >
                    <Text style={styles.habitEmoji}>{h.icon}</Text>
                    <Text style={[styles.habitName, isOn && styles.habitNameActive]}>{h.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );

      case "activities":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>O que fizeste?</Text>
            <TextInput
              style={styles.input}
              value={activityTitle}
              onChangeText={setActivityTitle}
              placeholder="Ex: Aula de yoga, Corrida..."
              placeholderTextColor={theme.taupeLight}
              testID="quick-activity-title"
            />
            {deepMode && (
              <View style={styles.deepFields}>
                <TextInput
                  style={styles.textArea}
                  value={activityDesc}
                  onChangeText={setActivityDesc}
                  placeholder="Detalhes da atividade..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  if (!category || !catInfo) return null;

  const conversational = CONVERSATIONAL_LABELS[category];
  const headerTitle = isEditing
    ? `Editar ${catInfo.label.toLowerCase()}`
    : (conversational?.modalTitle ?? catInfo.label);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.header, { backgroundColor: catInfo.colorLight }]}>
          <View style={styles.headerLeft}>
            <View style={[styles.catBadge, { backgroundColor: catInfo.color }]}>
              <Text style={styles.catBadgeEmoji}>{catInfo.emoji}</Text>
            </View>
            <Text style={[styles.headerTitle, { color: catInfo.color }]}>{headerTitle}</Text>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={handleClose} testID="close-quick-modal">
            <X size={20} color={theme.deepBrown} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderDayPartToggle()}

          {renderContent()}

          <TouchableOpacity
            style={styles.deepToggle}
            onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setDeepMode(!deepMode); }}
          >
            {deepMode ? <ChevronUp size={16} color={catInfo.color} /> : <ChevronDown size={16} color={catInfo.color} />}
            <Text style={[styles.deepToggleText, { color: catInfo.color }]}>
              {deepMode ? "Modo rápido" : "Aprofundar"}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <View style={styles.footer}>
          {isEditing && (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDelete}
              testID="delete-entry"
            >
              <Trash2 size={18} color={theme.error} />
              <Text style={styles.deleteBtnText}>Eliminar</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: catInfo.color }, !canSave && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!canSave}
            testID="quick-save"
          >
            <Text style={styles.saveBtnText}>{isEditing ? "Atualizar" : "Guardar"}</Text>
          </TouchableOpacity>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.sand,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  catBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  catBadgeEmoji: {
    fontSize: 18,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800" as const,
    flex: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  dayPartSection: {
    gap: 12,
  },
  dayPartToggleRow: {
    flexDirection: "row",
    gap: 8,
  },
  dayPartChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
  },
  dayPartEmoji: {
    fontSize: 16,
  },
  dayPartLabel: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.darkBrown,
  },
  dayPartLabelActive: {
    color: theme.white,
  },
  exactTimeToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 4,
  },
  exactTimeToggleText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  timeFieldsRow: {
    flexDirection: "row",
    gap: 12,
  },
  timeFieldWrap: {
    flex: 1,
    gap: 4,
  },
  timeFieldLabel: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: theme.cream,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  timeInput: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    minWidth: 50,
    paddingVertical: 10,
  },
  formSection: {
    gap: 12,
  },
  formLabel: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  input: {
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  textArea: {
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
    minHeight: 80,
    lineHeight: 22,
  },
  deepToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
  },
  deepToggleText: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
  deepFields: {
    gap: 12,
    marginTop: 4,
  },
  deepLabel: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.sand,
    backgroundColor: theme.marble,
    gap: 10,
  },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: theme.errorLight,
    borderWidth: 1,
    borderColor: theme.error,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.error,
  },
  saveBtn: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  saveBtnDisabled: {
    opacity: 0.4,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.white,
  },
  contextSection: {
    gap: 8,
  },
  contextRow: {
    gap: 6,
  },
  contextLabel: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  contextChipsRow: {
    gap: 6,
    paddingRight: 8,
  },
  contextChip: {
    backgroundColor: theme.cream,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  contextChipText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: theme.darkBrown,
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
  posterPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.cream,
    borderRadius: 14,
    padding: 12,
  },
  posterPreview: {
    width: 44,
    height: 64,
    borderRadius: 8,
  },
  posterTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  ratingLabel: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  halfRow: {
    flexDirection: "row",
    gap: 10,
  },
  halfInput: {
    flex: 1,
  },
  paramRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.marbleDark,
  },
  paramLabel: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: theme.darkBrown,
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
  habitName: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  habitNameActive: {
    color: theme.white,
  },
});
