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
  Switch,
} from "react-native";
import { Image } from "expo-image";
import { X, Clock, Search, ChevronDown, ChevronUp, Trash2, Sparkles } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import {
  QUICK_CATEGORIES,
  EXTRA_CATEGORIES,
  DEFAULT_HABITS,
  EMOTIONS,
  MULTIMEDIA_TYPES,
  MULTIMEDIA_PARAMS,
  CONVERSATIONAL_LABELS,
  DAY_BLOCK_CONFIG,
  MEAL_TYPES,
  FOOD_TYPES,
  LIQUID_TYPES,
  CUISINE_TYPES,
  SPORTS_TYPES,
  NEWS_CATEGORIES,
  NEWS_IMPACT,
  NEWS_RELEVANCE,
  PC_TYPES,
  SOCIAL_GROUPS,
  THOUGHT_TYPES,
} from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { useProfile } from "@/providers/ProfileProvider";
import {
  TimelineCategory,
  TimelineEntry,
  MultimediaEntry,
  DayPart,
  MealEntry,
  MealType,
  FoodType,
  LiquidType,
  SocialGroup,
  SleepData,
  SportsData,
  NewsData,
  PcData,
  ThoughtType,
} from "@/types/notebook";
import { getPeopleFromDay, getLocationsFromDay } from "@/utils/dayContext";
import RatingStars from "@/components/RatingStars";
import EmotionPill from "@/components/EmotionPill";

const ALL_CATEGORIES = [...QUICK_CATEGORIES, ...EXTRA_CATEGORIES];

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

function calcHoursSlept(bed: string, wake: string): number | undefined {
  if (!bed || !wake) return undefined;
  const [bh, bm] = bed.split(":").map(Number);
  const [wh, wm] = wake.split(":").map(Number);
  if (isNaN(bh) || isNaN(bm) || isNaN(wh) || isNaN(wm)) return undefined;
  let bedMins = bh * 60 + bm;
  let wakeMins = wh * 60 + wm;
  if (wakeMins <= bedMins) wakeMins += 24 * 60;
  const diff = (wakeMins - bedMins) / 60;
  return Math.round(diff * 10) / 10;
}

const SLEEP_BEDTIME_OPTIONS = [
  { label: "20-21h", midpoint: "20:30" },
  { label: "21-22h", midpoint: "21:30" },
  { label: "22-23h", midpoint: "22:30" },
  { label: "23-00h", midpoint: "23:30" },
  { label: "00-01h", midpoint: "00:30" },
  { label: "01h+", midpoint: "01:30" },
];

const SLEEP_WAKETIME_OPTIONS = [
  { label: "06-07h", midpoint: "06:30" },
  { label: "07-08h", midpoint: "07:30" },
  { label: "08-09h", midpoint: "08:30" },
  { label: "09-10h", midpoint: "09:30" },
  { label: "10h+", midpoint: "10:30" },
];

function calcHoursSleptFromPills(bedPill: string, wakePill: string): number | undefined {
  const bedMidpoint = SLEEP_BEDTIME_OPTIONS.find((option) => option.label === bedPill)?.midpoint;
  const wakeMidpoint = SLEEP_WAKETIME_OPTIONS.find((option) => option.label === wakePill)?.midpoint;
  if (!bedMidpoint || !wakeMidpoint) return undefined;
  return calcHoursSlept(bedMidpoint, wakeMidpoint);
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
    updateMood, toggleHabit, addMultimedia, addSocial, getOrCreateNotebook, updateNotebook, customHabits,
  } = useNotebooks();
  const { settings } = useProfile();
  const slideAnim = useRef(new Animated.Value(0)).current;

  const isEditing = !!existingEntry;

  const [deepMode, setDeepMode] = useState(false);
  const [time, setTime] = useState(getCurrentTime());
  const [endTime, setEndTime] = useState("");
  const [selectedDayPart, setSelectedDayPart] = useState<DayPart>(getDefaultDayPart());
  const [useExactTime, setUseExactTime] = useState(false);
  const [isFirstTime, setIsFirstTime] = useState(false);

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

  const [expandedMeal, setExpandedMeal] = useState<MealType | null>(null);
  const [meals, setMeals] = useState<Record<MealType, Partial<MealEntry>>>({
    breakfast: { meal: "breakfast", liquids: [], hasDessert: false },
    lunch: { meal: "lunch", liquids: [], hasDessert: false },
    dinner: { meal: "dinner", liquids: [], hasDessert: false },
  });
  const [foodWithWho, setFoodWithWho] = useState("");
  const [foodLocation, setFoodLocation] = useState("");
  const [foodNote, setFoodNote] = useState("");
  const [objectiveResponses, setObjectiveResponses] = useState<Record<string, boolean>>({});

  const [sleepBedTimePill, setSleepBedTimePill] = useState("");
  const [sleepWakeTimePill, setSleepWakeTimePill] = useState("");
  const [sleepBedTime, setSleepBedTime] = useState("");
  const [sleepWakeTime, setSleepWakeTime] = useState("");
  const [sleepHours, setSleepHours] = useState("");
  const [sleepQuality, setSleepQuality] = useState(0);
  const [sleepNote, setSleepNote] = useState("");

  const [thoughtType, setThoughtType] = useState<ThoughtType>("frase");
  const [thoughtText, setThoughtText] = useState("");
  const [sportsType, setSportsType] = useState("");
  const [sportsCompetition, setSportsCompetition] = useState("");
  const [sportsTeams, setSportsTeams] = useState("");
  const [sportsResult, setSportsResult] = useState("");
  const [sportsSupportedTeam, setSportsSupportedTeam] = useState("");
  const [sportsEmotion, setSportsEmotion] = useState("");
  const [sportsNote, setSportsNote] = useState("");
  const [newsTitle, setNewsTitle] = useState("");
  const [newsSource, setNewsSource] = useState("");
  const [newsCategory, setNewsCategory] = useState("");
  const [newsImpact, setNewsImpact] = useState("");
  const [newsRelevance, setNewsRelevance] = useState("");
  const [newsNote, setNewsNote] = useState("");
  const [pcType, setPcType] = useState("");
  const [pcSubCategory, setPcSubCategory] = useState("");
  const [pcDuration, setPcDuration] = useState("");
  const [pcNote, setPcNote] = useState("");

  const catInfo = useMemo(
    () => ALL_CATEGORIES.find((c) => c.key === category),
    [category]
  );

  const nb = useMemo(() => getOrCreateNotebook(date), [date, getOrCreateNotebook]);

  const configuredContacts = useMemo(
    () => Array.from(new Set(settings.contacts.map((contact) => contact.trim()).filter(Boolean))),
    [settings.contacts]
  );
  const configuredLocations = useMemo(
    () => Array.from(new Set(settings.locations.map((location) => location.trim()).filter(Boolean))),
    [settings.locations]
  );
  const moodOptions = useMemo(() => {
    const seen = new Set<string>();
    return [...settings.customEmotions, ...EMOTIONS].filter((emotion) => {
      const key = emotion.label.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [settings.customEmotions]);
  const availableHabits = useMemo(() => {
    const completedById = new Map(nb.habits.map((habit) => [habit.id, habit.completed]));
    return [...customHabits, ...DEFAULT_HABITS].map((habit) => ({
      ...habit,
      completed: completedById.get(habit.id) ?? false,
    }));
  }, [customHabits, nb.habits]);
  const dayPeople = useMemo(
    () => getPeopleFromDay(nb).filter((person) => !configuredContacts.includes(person)),
    [configuredContacts, nb]
  );
  const dayLocations = useMemo(
    () => getLocationsFromDay(nb).filter((location) => !configuredLocations.includes(location)),
    [configuredLocations, nb]
  );
  const filledMeal = useMemo(
    () => Object.values(meals).find((meal) => meal.foodType),
    [meals]
  );
  const activeCategoryObjectives = useMemo(() => {
    if (category !== "sleep" && category !== "food") return [];
    return settings.objectives.filter(
      (objective) => objective.isActive && objective.cardCategory === category
    );
  }, [category, settings.objectives]);
  const selectedMealLiquids = filledMeal?.liquids || [];
  const foodObjectiveWarnings = useMemo(() => {
    if (category !== "food" || !filledMeal) return [];
    const warnings: string[] = [];
    const activeIds = new Set(activeCategoryObjectives.map((objective) => objective.id));

    if (activeIds.has("no_fastfood") && filledMeal.foodType === "fastfood") {
      warnings.push("Este registo entra em conflito com o objetivo Sem fast food.");
    }
    if (activeIds.has("no_alcohol") && selectedMealLiquids.includes("alcool")) {
      warnings.push("Selecionaste álcool e tens o objetivo Sem álcool ativo.");
    }

    return warnings;
  }, [activeCategoryObjectives, category, filledMeal, selectedMealLiquids]);
  const activeFoodMealKey = useMemo(() => {
    if (expandedMeal) return expandedMeal;
    if (filledMeal?.meal) return filledMeal.meal as MealType;
    return null;
  }, [expandedMeal, filledMeal]);
  const activeFoodMealState = activeFoodMealKey ? meals[activeFoodMealKey] : undefined;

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
        setIsFirstTime(existingEntry.isFirstTime || false);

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
          case "sleep":
            if (existingEntry.sleepData) {
              setSleepBedTimePill(existingEntry.sleepData.bedTimePill || "");
              setSleepWakeTimePill(existingEntry.sleepData.wakeTimePill || "");
              setSleepBedTime(existingEntry.sleepData.bedTime || "");
              setSleepWakeTime(existingEntry.sleepData.wakeTime || "");
              setSleepHours(existingEntry.sleepData.hoursSlept?.toString() || "");
              setSleepQuality(existingEntry.sleepData.quality);
              setSleepNote(existingEntry.sleepData.note || "");
            }
            break;
          case "thought":
            if (existingEntry.thoughtData) {
              setThoughtType(existingEntry.thoughtData.type);
              setThoughtText(existingEntry.thoughtData.text);
            }
            break;
          case "sports":
            if (existingEntry.sportsData) {
              setSportsType(existingEntry.sportsData.sportType || "");
              setSportsCompetition(existingEntry.sportsData.competition || "");
              setSportsTeams(existingEntry.sportsData.teams || "");
              setSportsResult(existingEntry.sportsData.result || "");
              setSportsSupportedTeam(existingEntry.sportsData.supportedTeam || "");
              setSportsEmotion(existingEntry.sportsData.emotion || "");
              setSportsNote(existingEntry.subtitle || "");
            }
            break;
          case "news":
            if (existingEntry.newsData) {
              setNewsTitle(existingEntry.newsData.title || existingEntry.title);
              setNewsSource(existingEntry.newsData.source || "");
              setNewsCategory(existingEntry.newsData.category || "");
              setNewsImpact(existingEntry.newsData.impact || "");
              setNewsRelevance(existingEntry.newsData.personalRelevance || "");
              setNewsNote(existingEntry.subtitle || "");
            }
            break;
          case "pc":
            if (existingEntry.pcData) {
              setPcType(existingEntry.pcData.type || "");
              setPcSubCategory(existingEntry.pcData.subCategory || "");
              setPcDuration(existingEntry.pcData.duration?.toString() || "");
              setPcNote(existingEntry.subtitle || "");
            }
            break;
          case "food":
            if (existingEntry.mealData) {
              const md = existingEntry.mealData;
              setExpandedMeal(md.meal);
              setMeals((prev) => ({
                ...prev,
                [md.meal]: { ...md },
              }));
              setFoodWithWho(md.withWho || "");
              setFoodLocation(md.location || "");
              setFoodNote(md.note || "");
            }
            break;
        }
      } else {
        setTime(getCurrentTime());
        setSelectedDayPart(getDefaultDayPart());
        setUseExactTime(false);
        setIsFirstTime(false);
      }
    }
  }, [visible, existingEntry, slideAnim]);

  const resetAllFields = useCallback(() => {
    setDeepMode(false);
    setTime(getCurrentTime());
    setEndTime("");
    setSelectedDayPart(getDefaultDayPart());
    setUseExactTime(false);
    setIsFirstTime(false);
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
    setExpandedMeal(null);
    setMeals({
      breakfast: { meal: "breakfast", liquids: [], hasDessert: false },
      lunch: { meal: "lunch", liquids: [], hasDessert: false },
      dinner: { meal: "dinner", liquids: [], hasDessert: false },
    });
    setFoodWithWho("");
    setFoodLocation("");
    setFoodNote("");
    setObjectiveResponses({});
    setSleepBedTimePill("");
    setSleepWakeTimePill("");
    setSleepBedTime("");
    setSleepWakeTime("");
    setSleepHours("");
    setSleepQuality(0);
    setSleepNote("");
    setThoughtType("frase");
    setThoughtText("");
    setSportsType("");
    setSportsCompetition("");
    setSportsTeams("");
    setSportsResult("");
    setSportsSupportedTeam("");
    setSportsEmotion("");
    setSportsNote("");
    setNewsTitle("");
    setNewsSource("");
    setNewsCategory("");
    setNewsImpact("");
    setNewsRelevance("");
    setNewsNote("");
    setPcType("");
    setPcSubCategory("");
    setPcDuration("");
    setPcNote("");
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
    } else if (category === "food") {
      setFoodWithWho((prev) => prev ? `${prev}, ${person}` : person);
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
    } else if (category === "food") {
      setFoodLocation(location);
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [category]);

  const updateMealField = useCallback(<K extends keyof MealEntry>(meal: MealType, field: K, value: MealEntry[K]) => {
    setMeals((prev) => ({
      ...prev,
      [meal]: { ...prev[meal], [field]: value },
    }));
  }, []);

  const toggleMealLiquid = useCallback((meal: MealType, liquid: LiquidType) => {
    setMeals((prev) => {
      const current = prev[meal].liquids || [];
      const updated = current.includes(liquid)
        ? current.filter((l) => l !== liquid)
        : [...current, liquid];
      return { ...prev, [meal]: { ...prev[meal], liquids: updated } };
    });
  }, []);

  const setObjectiveResponse = useCallback((objectiveId: string, met: boolean) => {
    setObjectiveResponses((prev) => ({ ...prev, [objectiveId]: met }));
  }, []);

  useEffect(() => {
    if (!visible || (category !== "sleep" && category !== "food")) return;

    const objectiveStatusMap = new Map((nb.objectives ?? []).map((status) => [status.objectiveId, status.met]));
    const nextResponses: Record<string, boolean> = {};

    activeCategoryObjectives.forEach((objective) => {
      const existing = objectiveStatusMap.get(objective.id);
      if (existing !== undefined) {
        nextResponses[objective.id] = existing;
      }
    });

    setObjectiveResponses(nextResponses);
  }, [activeCategoryObjectives, category, nb.objectives, visible]);

  useEffect(() => {
    if (category !== "sleep") return;

    const calc =
      sleepBedTime && sleepWakeTime
        ? calcHoursSlept(sleepBedTime, sleepWakeTime)
        : sleepBedTimePill && sleepWakeTimePill
          ? calcHoursSleptFromPills(sleepBedTimePill, sleepWakeTimePill)
          : undefined;

    if (calc !== undefined) {
      setSleepHours(calc.toString());
    } else if (!sleepBedTime && !sleepWakeTime && !sleepBedTimePill && !sleepWakeTimePill) {
      setSleepHours("");
    }
  }, [sleepBedTime, sleepWakeTime, sleepBedTimePill, sleepWakeTimePill, category]);

  const sleepHoursBadge = useMemo(() => {
    const hours = parseFloat(sleepHours);
    if (Number.isNaN(hours) || hours <= 0) return null;
    if (hours >= 7) {
      return { label: "🟢 ≥7h", color: theme.success, backgroundColor: theme.successLight };
    }
    if (hours >= 5) {
      return { label: "🟡 5-7h", color: theme.gold, backgroundColor: "#F7F0DC" };
    }
    return { label: "🔴 <5h", color: theme.error, backgroundColor: theme.errorLight };
  }, [sleepHours]);

  const shouldShowFirstTimeToggle = useMemo(
    () => category === "food" || category === "media" || category === "social" || category === "local",
    [category]
  );

  const canSave = useMemo(() => {
    switch (category) {
      case "mood": return moodEmotions.length > 0;
      case "social": return socialTitle.trim().length > 0;
      case "local": return localTitle.trim().length > 0;
      case "media": return mediaTitle.trim().length > 0;
      case "habits": return Object.values(habitToggles).some(Boolean);
      case "activities": return activityTitle.trim().length > 0;
      case "food": {
        const anyMealHasType = Object.values(meals).some((m) => m.foodType);
        return anyMealHasType;
      }
      case "sleep": return sleepQuality > 0;
      case "thought": return thoughtText.trim().length > 0;
      case "sports": return sportsType.trim().length > 0;
      case "news": return newsTitle.trim().length > 0 && newsCategory.trim().length > 0 && newsImpact.trim().length > 0 && newsRelevance.trim().length > 0;
      case "pc": return pcType.trim().length > 0;
      default: return false;
    }
  }, [category, moodEmotions, socialTitle, localTitle, mediaTitle, habitToggles, activityTitle, meals, sleepQuality, thoughtText, sportsType, newsTitle, newsCategory, newsImpact, newsRelevance, pcType]);

  const handleSave = useCallback(() => {
    if (!category || !canSave) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let title = "";
    let subtitle: string | undefined;
    let emoji: string | undefined = catInfo?.emoji;
    let mealData: MealEntry | undefined;
    let sleepDataObj: SleepData | undefined;
    let thoughtDataObj: { type: ThoughtType; text: string } | undefined;
    let sportsDataObj: SportsData | undefined;
    let newsDataObj: NewsData | undefined;
    let pcDataObj: PcData | undefined;
    let updatedObjectives = nb.objectives ?? [];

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
      case "food": {
        const filledMeal = Object.values(meals).find((m) => m.foodType);
        if (!filledMeal) break;
        const mealLabel = MEAL_TYPES.find((m) => m.key === filledMeal.meal)?.label ?? "";
        const typeLabel = FOOD_TYPES.find((f) => f.key === filledMeal.foodType)?.label?.toLowerCase() ?? "";
        if (filledMeal.dishName?.trim()) {
          title = `${mealLabel}: ${filledMeal.dishName.trim()}`;
        } else if (filledMeal.foodType === "restaurante" || filledMeal.foodType === "fastfood") {
          title = `${mealLabel} fora`;
        } else {
          title = `${mealLabel} ${typeLabel}`;
        }
        subtitle = [
          filledMeal.mealTime?.trim(),
          filledMeal.socialGroup,
          filledMeal.location?.trim() || foodLocation.trim(),
        ].filter(Boolean).join(" • ") || undefined;
        emoji = MEAL_TYPES.find((m) => m.key === filledMeal.meal)?.emoji;
        mealData = {
          meal: filledMeal.meal as MealType,
          foodType: filledMeal.foodType as FoodType,
          cuisineType: filledMeal.cuisineType?.trim() || undefined,
          dishName: filledMeal.dishName?.trim() || undefined,
          mealTime: filledMeal.mealTime?.trim() || undefined,
          socialGroup: filledMeal.socialGroup as SocialGroup | undefined,
          liquids: (filledMeal.liquids || []) as LiquidType[],
          hasDessert: filledMeal.hasDessert || false,
          location: filledMeal.location?.trim() || foodLocation.trim() || undefined,
          withWho: foodWithWho.trim() || undefined,
          note: foodNote.trim() || undefined,
        };
        break;
      }
      case "sleep": {
        const hrs = parseFloat(sleepHours);
        if (!isNaN(hrs) && hrs > 0) {
          title = `Dormi ${hrs}h`;
        } else {
          title = "Sono registado";
        }
        subtitle = sleepQuality > 0 ? `${"★".repeat(sleepQuality)}${"☆".repeat(5 - sleepQuality)}` : undefined;
        sleepDataObj = {
          bedTimePill: sleepBedTimePill || undefined,
          wakeTimePill: sleepWakeTimePill || undefined,
          bedTime: sleepBedTime.trim() || undefined,
          wakeTime: sleepWakeTime.trim() || undefined,
          hoursSlept: !isNaN(hrs) ? hrs : undefined,
          quality: sleepQuality,
          note: sleepNote.trim() || undefined,
        };
        break;
      }
      case "thought": {
        const typeInfo = THOUGHT_TYPES.find((t) => t.key === thoughtType);
        title = thoughtText.trim().length > 40 ? thoughtText.trim().slice(0, 40) + "..." : thoughtText.trim();
        subtitle = typeInfo?.label;
        emoji = typeInfo?.emoji;
        thoughtDataObj = {
          type: thoughtType,
          text: thoughtText.trim(),
        };
        break;
      }
      case "sports": {
        const selectedSport = SPORTS_TYPES.find((sport) => sport.key === sportsType);
        title = sportsTeams.trim() || selectedSport?.label || "Desporto assistido";
        subtitle = [sportsCompetition.trim(), sportsResult.trim(), sportsEmotion.trim()].filter(Boolean).join(" • ") || sportsNote.trim() || undefined;
        emoji = selectedSport?.emoji ?? catInfo?.emoji;
        sportsDataObj = {
          sportType: sportsType,
          competition: sportsCompetition.trim() || undefined,
          teams: sportsTeams.trim() || undefined,
          result: sportsResult.trim() || undefined,
          supportedTeam: sportsSupportedTeam.trim() || undefined,
          emotion: sportsEmotion.trim() || undefined,
        };
        break;
      }
      case "news": {
        title = newsTitle.trim();
        subtitle = [newsSource.trim(), newsCategory.trim(), newsImpact.trim()].filter(Boolean).join(" • ") || newsNote.trim() || undefined;
        emoji = catInfo?.emoji;
        newsDataObj = {
          title: newsTitle.trim(),
          source: newsSource.trim() || undefined,
          category: newsCategory.trim(),
          impact: newsImpact.trim(),
          personalRelevance: newsRelevance.trim(),
        };
        break;
      }
      case "pc": {
        const selectedPcType = PC_TYPES.find((item) => item.key === pcType);
        const durationNumber = Number(pcDuration);
        title = selectedPcType?.label ?? "PC";
        subtitle = [pcSubCategory.trim(), Number.isFinite(durationNumber) && durationNumber > 0 ? `${durationNumber} min` : "", pcNote.trim()].filter(Boolean).join(" • ") || undefined;
        emoji = selectedPcType?.emoji ?? catInfo?.emoji;
        pcDataObj = {
          type: pcType,
          subCategory: pcSubCategory.trim() || undefined,
          duration: Number.isFinite(durationNumber) && durationNumber > 0 ? durationNumber : undefined,
        };
        break;
      }
    }

    if (activeCategoryObjectives.length > 0) {
      const objectivesMap = new Map((nb.objectives ?? []).map((status) => [status.objectiveId, status]));
      activeCategoryObjectives.forEach((objective) => {
        const answer = objectiveResponses[objective.id];
        if (answer === undefined) return;
        objectivesMap.set(objective.id, { objectiveId: objective.id, met: answer });
      });
      updatedObjectives = Array.from(objectivesMap.values());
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
        isFirstTime: shouldShowFirstTimeToggle && isFirstTime ? true : undefined,
        mealData,
        sleepData: sleepDataObj,
        thoughtData: thoughtDataObj,
        sportsData: sportsDataObj,
        newsData: newsDataObj,
        pcData: pcDataObj,
      });
      onSaved({
        ...existingEntry,
        category,
        time: entryTime,
        endTime: entryEndTime,
        dayPart: entryDayPart,
        title,
        subtitle,
        emoji,
        isFirstTime: shouldShowFirstTimeToggle && isFirstTime ? true : undefined,
        mealData,
        sleepData: sleepDataObj,
        thoughtData: thoughtDataObj,
        sportsData: sportsDataObj,
        newsData: newsDataObj,
        pcData: pcDataObj,
      });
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
        isFirstTime: shouldShowFirstTimeToggle && isFirstTime ? true : undefined,
        mealData,
        sleepData: sleepDataObj,
        thoughtData: thoughtDataObj,
        sportsData: sportsDataObj,
        newsData: newsDataObj,
        pcData: pcDataObj,
      };
      addTimelineEntry(date, entry);
      onSaved(entry);
    }

    if (updatedObjectives.length !== (nb.objectives ?? []).length || activeCategoryObjectives.some((objective) => objectiveResponses[objective.id] !== undefined)) {
      updateNotebook(date, { objectives: updatedObjectives });
    }

    resetAllFields();
    onClose();
  }, [
    category, canSave, catInfo, time, endTime, useExactTime, selectedDayPart, date,
    isEditing, existingEntry, isFirstTime, shouldShowFirstTimeToggle,
    moodEmotions, moodNote,
    socialTitle, socialDesc, socialLocation,
    localTitle, localDesc,
    mediaType, mediaTitle, mediaRating, mediaWithWho, mediaWhere, mediaNote, mediaParamRatings, mediaPosterUrl,
    habitToggles,
    activityTitle, activityDesc,
    meals, foodWithWho, foodLocation, foodNote,
    objectiveResponses, activeCategoryObjectives, nb.objectives,
    sleepBedTimePill, sleepWakeTimePill, sleepBedTime, sleepWakeTime, sleepHours, sleepQuality, sleepNote,
    thoughtType, thoughtText,
    sportsType, sportsCompetition, sportsTeams, sportsResult, sportsSupportedTeam, sportsEmotion, sportsNote,
    newsTitle, newsSource, newsCategory, newsImpact, newsRelevance, newsNote,
    pcType, pcSubCategory, pcDuration, pcNote,
    updateMood, addSocial, addMultimedia, toggleHabit,
    updateNotebook,
    addTimelineEntry, updateTimelineEntry,
    onSaved, onClose, resetAllFields,
  ]);

  const showContextChips = category === "social" || category === "media" || category === "local" || category === "food";

  const renderContextChips = () => {
    if (!showContextChips) return null;
    const showPeople = category === "social" || category === "media" || category === "food";
    const showLocations = category === "social" || category === "media" || category === "local" || category === "food";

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

  const renderConfiguredContextChips = () => {
    if (!showContextChips) return null;
    const showPeople = category === "social" || category === "media" || category === "food";
    const showLocations = category === "social" || category === "media" || category === "local" || category === "food";

    return (
      <>
        {(showPeople && configuredContacts.length > 0) || (showLocations && configuredLocations.length > 0) ? (
          <View style={styles.contextSection}>
            {showPeople && configuredContacts.length > 0 ? (
              <View style={styles.contextRow}>
                <Text style={styles.contextLabel}>Pessoas guardadas:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contextChipsRow}>
                  {configuredContacts.map((person) => (
                    <TouchableOpacity key={person} style={styles.contextChip} onPress={() => addContextPerson(person)}>
                      <Text style={styles.contextChipText}>{`👤 ${person}`}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}
            {showLocations && configuredLocations.length > 0 ? (
              <View style={styles.contextRow}>
                <Text style={styles.contextLabel}>Locais guardados:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contextChipsRow}>
                  {configuredLocations.map((location) => (
                    <TouchableOpacity key={location} style={styles.contextChip} onPress={() => addContextLocation(location)}>
                      <Text style={styles.contextChipText}>{`📍 ${location}`}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>
        ) : null}
        {renderContextChips()}
      </>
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

  const renderFirstTimeToggle = () => {
    if (!shouldShowFirstTimeToggle) return null;

    return (
      <View style={styles.firstTimeRow}>
        <View style={styles.firstTimeLeft}>
          <Sparkles size={16} color={isFirstTime ? "#D4A04A" : theme.taupe} />
          <Text style={[styles.firstTimeLabel, isFirstTime && styles.firstTimeLabelActive]}>Primeira vez? ✨</Text>
        </View>
        <Switch
          value={isFirstTime}
          onValueChange={(val) => {
            setIsFirstTime(val);
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
          trackColor={{ false: theme.sand, true: "#E2D4B0" }}
          thumbColor={isFirstTime ? "#D4A04A" : theme.sandDark}
          testID="first-time-toggle"
        />
      </View>
    );
  };

  const renderObjectiveConfirmations = () => {
    if (activeCategoryObjectives.length === 0) return null;

    return (
      <View style={styles.objectiveSection}>
        <Text style={styles.deepLabel}>Objetivos ativos</Text>
        {activeCategoryObjectives.map((objective) => {
          const answer = objectiveResponses[objective.id];
          return (
            <View key={objective.id} style={styles.objectiveCard}>
              <View style={styles.objectiveCardHeader}>
                <Text style={styles.objectiveEmoji}>{objective.emoji}</Text>
                <Text style={styles.objectiveLabel}>{objective.label}</Text>
              </View>
              <View style={styles.objectiveActions}>
                <TouchableOpacity
                  style={[
                    styles.objectiveActionButton,
                    answer === true && styles.objectiveActionButtonPositive,
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setObjectiveResponse(objective.id, true);
                  }}
                >
                  <Text
                    style={[
                      styles.objectiveActionText,
                      answer === true && styles.objectiveActionTextActive,
                    ]}
                  >
                    ✓
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.objectiveActionButton,
                    answer === false && styles.objectiveActionButtonNegative,
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setObjectiveResponse(objective.id, false);
                  }}
                >
                  <Text
                    style={[
                      styles.objectiveActionText,
                      answer === false && styles.objectiveActionTextActive,
                    ]}
                  >
                    ✕
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const renderMealBlock = (mealKey: MealType) => {
    const mealInfo = MEAL_TYPES.find((m) => m.key === mealKey);
    const mealState = meals[mealKey];
    const isExpanded = expandedMeal === mealKey;
    const accentColor = catInfo?.color ?? "#C4916A";

    return (
      <View key={mealKey} style={styles.mealBlock}>
        <TouchableOpacity
          style={[styles.mealHeader, isExpanded && { backgroundColor: catInfo?.colorLight ?? "#F5EBE1" }]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setExpandedMeal(isExpanded ? null : mealKey);
          }}
          activeOpacity={0.7}
        >
          <Text style={styles.mealEmoji}>{mealInfo?.emoji}</Text>
          <Text style={styles.mealLabel}>{mealInfo?.label}</Text>
          {mealState.foodType && (
            <View style={[styles.mealFilledBadge, { backgroundColor: accentColor }]}>
              <Text style={styles.mealFilledText}>✓</Text>
            </View>
          )}
          <View style={styles.mealChevron}>
            {isExpanded ? <ChevronUp size={16} color={theme.taupe} /> : <ChevronDown size={16} color={theme.taupe} />}
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.mealContent}>
            <Text style={styles.mealSubLabel}>Tipo</Text>
            <View style={styles.chipsRow}>
              {FOOD_TYPES.map((ft) => {
                const isActive = mealState.foodType === ft.key;
                return (
                  <TouchableOpacity
                    key={ft.key}
                    style={[styles.chip, isActive && { backgroundColor: accentColor, borderColor: accentColor }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      updateMealField(mealKey, "foodType", isActive ? undefined : ft.key);
                    }}
                  >
                    <Text style={styles.chipEmoji}>{ft.emoji}</Text>
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{ft.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.mealSubLabel}>Líquidos</Text>
            <View style={styles.chipsRow}>
              {LIQUID_TYPES.map((lt) => {
                const isActive = (mealState.liquids || []).includes(lt.key);
                return (
                  <TouchableOpacity
                    key={lt.key}
                    style={[styles.chip, isActive && { backgroundColor: accentColor, borderColor: accentColor }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      toggleMealLiquid(mealKey, lt.key);
                    }}
                  >
                    <Text style={styles.chipEmoji}>{lt.emoji}</Text>
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{lt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.dessertRow}>
              <Text style={styles.mealSubLabel}>Sobremesa</Text>
              <Switch
                value={mealState.hasDessert || false}
                onValueChange={(val) => updateMealField(mealKey, "hasDessert", val)}
                trackColor={{ false: theme.sand, true: catInfo?.colorLight ?? "#F5EBE1" }}
                thumbColor={mealState.hasDessert ? accentColor : theme.sandDark}
              />
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderContent = () => {
    switch (category) {
      case "mood":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Como te sentiste?</Text>
            <View style={styles.emotionGrid}>
              {moodOptions.map((e) => (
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
            {renderConfiguredContextChips()}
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
            {renderConfiguredContextChips()}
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
                {renderConfiguredContextChips()}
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
              {availableHabits.slice(0, deepMode ? availableHabits.length : 8).map((h) => {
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

      case "food":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>O que comeste?</Text>
            {(["breakfast", "lunch", "dinner"] as MealType[]).map((m) => renderMealBlock(m))}
            {activeFoodMealKey && activeFoodMealState && (
              <View style={styles.deepFields}>
                <Text style={styles.deepLabel}>Detalhes de {MEAL_TYPES.find((meal) => meal.key === activeFoodMealKey)?.label?.toLowerCase()}</Text>
                <View style={styles.chipsRow}>
                  {CUISINE_TYPES.map((cuisine) => {
                    const isActive = activeFoodMealState.cuisineType === cuisine;
                    return (
                      <TouchableOpacity
                        key={cuisine}
                        style={[styles.chip, isActive && { backgroundColor: catInfo?.color ?? "#C4916A", borderColor: catInfo?.color ?? "#C4916A" }]}
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          updateMealField(activeFoodMealKey, "cuisineType", isActive ? undefined : cuisine);
                        }}
                      >
                        <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{cuisine}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  style={styles.input}
                  value={activeFoodMealState.dishName || ""}
                  onChangeText={(value) => updateMealField(activeFoodMealKey, "dishName", value)}
                  placeholder="Que prato?"
                  placeholderTextColor={theme.taupeLight}
                />

                <View style={styles.halfRow}>
                  <TextInput
                    style={[styles.input, styles.halfInput]}
                    value={activeFoodMealState.mealTime || ""}
                    onChangeText={(value) => updateMealField(activeFoodMealKey, "mealTime", value)}
                    placeholder="Hora (HH:MM)"
                    placeholderTextColor={theme.taupeLight}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                  <TextInput
                    style={[styles.input, styles.halfInput]}
                    value={activeFoodMealState.location || foodLocation}
                    onChangeText={(value) => {
                      updateMealField(activeFoodMealKey, "location", value);
                      setFoodLocation(value);
                    }}
                    placeholder="Onde"
                    placeholderTextColor={theme.taupeLight}
                  />
                </View>

                <Text style={styles.deepLabel}>Grupo social</Text>
                <View style={styles.chipsRow}>
                  {SOCIAL_GROUPS.map((group) => {
                    const isActive = activeFoodMealState.socialGroup === group;
                    return (
                      <TouchableOpacity
                        key={group}
                        style={[styles.chip, isActive && { backgroundColor: catInfo?.color ?? "#C4916A", borderColor: catInfo?.color ?? "#C4916A" }]}
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          updateMealField(activeFoodMealKey, "socialGroup", isActive ? undefined : group as SocialGroup);
                        }}
                      >
                        <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{group}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
            {renderObjectiveConfirmations()}
            {foodObjectiveWarnings.map((warning) => (
              <View key={warning} style={styles.objectiveWarning}>
                <Text style={styles.objectiveWarningText}>{warning}</Text>
              </View>
            ))}
            {renderConfiguredContextChips()}
            <View style={styles.halfRow}>
              <TextInput
                style={[styles.input, styles.halfInput]}
                value={foodWithWho}
                onChangeText={setFoodWithWho}
                placeholder="Com quem"
                placeholderTextColor={theme.taupeLight}
              />
              <TextInput
                style={[styles.input, styles.halfInput]}
                value={foodLocation}
                onChangeText={setFoodLocation}
                placeholder="Onde"
                placeholderTextColor={theme.taupeLight}
              />
            </View>
            {deepMode && (
              <View style={styles.deepFields}>
                <TextInput
                  style={styles.textArea}
                  value={foodNote}
                  onChangeText={setFoodNote}
                  placeholder="Notas sobre a refeição..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            )}
          </View>
        );

      case "sleep":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Como foi o teu sono?</Text>
            <View style={styles.sleepTimeRow}>
              <View style={styles.sleepTimeBlock}>
                <Text style={styles.sleepTimeLabel}>🌙 Deitei-me</Text>
                <View style={styles.sleepPillsRow}>
                  {SLEEP_BEDTIME_OPTIONS.map((option) => {
                    const isActive = sleepBedTimePill === option.label;
                    return (
                      <TouchableOpacity
                        key={option.label}
                        style={[
                          styles.sleepPill,
                          isActive && { backgroundColor: theme.gold, borderColor: theme.warmBrown },
                        ]}
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setSleepBedTimePill((current) => current === option.label ? "" : option.label);
                        }}
                      >
                        <Text style={[styles.sleepPillLabel, isActive && styles.sleepPillLabelActive]}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
              <View style={styles.sleepTimeBlock}>
                <Text style={styles.sleepTimeLabel}>☀️ Acordei</Text>
                <View style={styles.sleepPillsRow}>
                  {SLEEP_WAKETIME_OPTIONS.map((option) => {
                    const isActive = sleepWakeTimePill === option.label;
                    return (
                      <TouchableOpacity
                        key={option.label}
                        style={[
                          styles.sleepPill,
                          isActive && { backgroundColor: theme.gold, borderColor: theme.warmBrown },
                        ]}
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setSleepWakeTimePill((current) => current === option.label ? "" : option.label);
                        }}
                      >
                        <Text style={[styles.sleepPillLabel, isActive && styles.sleepPillLabelActive]}>
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.sleepHoursRow}>
              <Text style={styles.sleepHoursLabel}>Horas dormidas</Text>
              <View style={styles.sleepHoursInput}>
                <Text style={styles.sleepHoursValue}>{sleepHours || "—"}</Text>
                <Text style={styles.sleepHoursUnit}>h</Text>
              </View>
            </View>

            {sleepHoursBadge && (
              <View style={[styles.sleepBadge, { backgroundColor: sleepHoursBadge.backgroundColor }]}>
                <Text style={[styles.sleepBadgeText, { color: sleepHoursBadge.color }]}>
                  {sleepHoursBadge.label}
                </Text>
              </View>
            )}

            <View style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>Qualidade</Text>
              <RatingStars rating={sleepQuality} onRate={setSleepQuality} size={26} />
            </View>

            {renderObjectiveConfirmations()}

            {deepMode && (
              <View style={styles.deepFields}>
                <Text style={styles.deepLabel}>Hora exata (opcional)</Text>
                <View style={styles.sleepTimeRow}>
                  <View style={styles.sleepTimeBlock}>
                    <Text style={styles.sleepTimeHint}>Deitei-me</Text>
                    <View style={styles.timeRow}>
                      <Clock size={14} color={theme.taupe} />
                      <TextInput
                        style={styles.timeInput}
                        value={sleepBedTime}
                        onChangeText={setSleepBedTime}
                        placeholder="23:30"
                        placeholderTextColor={theme.taupeLight}
                        keyboardType="numbers-and-punctuation"
                        maxLength={5}
                      />
                    </View>
                  </View>
                  <View style={styles.sleepTimeBlock}>
                    <Text style={styles.sleepTimeHint}>Acordei</Text>
                    <View style={styles.timeRow}>
                      <Clock size={14} color={theme.taupe} />
                      <TextInput
                        style={styles.timeInput}
                        value={sleepWakeTime}
                        onChangeText={setSleepWakeTime}
                        placeholder="07:30"
                        placeholderTextColor={theme.taupeLight}
                        keyboardType="numbers-and-punctuation"
                        maxLength={5}
                      />
                    </View>
                  </View>
                </View>
                <TextInput
                  style={styles.textArea}
                  value={sleepNote}
                  onChangeText={setSleepNote}
                  placeholder="Sonhos, qualidade, notas..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />
              </View>
            )}
          </View>
        );

      case "thought":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Que tipo de pensamento?</Text>
            <View style={styles.chipsRow}>
              {THOUGHT_TYPES.map((tt) => {
                const isActive = thoughtType === tt.key;
                const accentColor = catInfo?.color ?? "#7E9E6A";
                return (
                  <TouchableOpacity
                    key={tt.key}
                    style={[styles.chip, isActive && { backgroundColor: accentColor, borderColor: accentColor }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setThoughtType(tt.key);
                    }}
                  >
                    <Text style={styles.chipEmoji}>{tt.emoji}</Text>
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{tt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={styles.textArea}
              value={thoughtText}
              onChangeText={setThoughtText}
              placeholder={
                thoughtType === "frase" ? "Escreve a frase..." :
                thoughtType === "conversa" ? "Com quem e o que disseram..." :
                thoughtType === "dialogo_filme" ? "O diálogo que te marcou..." :
                "Descreve a tua ideia..."
              }
              placeholderTextColor={theme.taupeLight}
              multiline
              textAlignVertical="top"
              testID="quick-thought-text"
            />
          </View>
        );

      case "sports":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Que desporto viste?</Text>
            <View style={styles.chipsRow}>
              {SPORTS_TYPES.map((sport) => {
                const isActive = sportsType === sport.key;
                return (
                  <TouchableOpacity
                    key={sport.key}
                    style={[styles.chip, isActive && { backgroundColor: catInfo?.color ?? "#4A8B6A", borderColor: catInfo?.color ?? "#4A8B6A" }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSportsType((current) => current === sport.key ? "" : sport.key);
                    }}
                  >
                    <Text style={styles.chipEmoji}>{sport.emoji}</Text>
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{sport.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput style={styles.input} value={sportsCompetition} onChangeText={setSportsCompetition} placeholder="Competição" placeholderTextColor={theme.taupeLight} />
            <TextInput style={styles.input} value={sportsTeams} onChangeText={setSportsTeams} placeholder="Confronto / equipas" placeholderTextColor={theme.taupeLight} />
            {deepMode && (
              <View style={styles.deepFields}>
                <TextInput style={styles.input} value={sportsResult} onChangeText={setSportsResult} placeholder="Resultado" placeholderTextColor={theme.taupeLight} />
                <TextInput style={styles.input} value={sportsSupportedTeam} onChangeText={setSportsSupportedTeam} placeholder="Equipa apoiada" placeholderTextColor={theme.taupeLight} />
                <TextInput style={styles.input} value={sportsEmotion} onChangeText={setSportsEmotion} placeholder="Emoção sentida" placeholderTextColor={theme.taupeLight} />
                <TextInput style={styles.textArea} value={sportsNote} onChangeText={setSportsNote} placeholder="Nota opcional..." placeholderTextColor={theme.taupeLight} multiline textAlignVertical="top" />
              </View>
            )}
          </View>
        );

      case "news":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Que notícia marcou o teu dia?</Text>
            <TextInput style={styles.input} value={newsTitle} onChangeText={setNewsTitle} placeholder="Título da notícia" placeholderTextColor={theme.taupeLight} />
            <TextInput style={styles.input} value={newsSource} onChangeText={setNewsSource} placeholder="Fonte (opcional)" placeholderTextColor={theme.taupeLight} />
            <Text style={styles.deepLabel}>Categoria</Text>
            <View style={styles.chipsRow}>
              {NEWS_CATEGORIES.map((item) => {
                const isActive = newsCategory === item;
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.chip, isActive && { backgroundColor: catInfo?.color ?? "#5A6E8C", borderColor: catInfo?.color ?? "#5A6E8C" }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setNewsCategory((current) => current === item ? "" : item);
                    }}
                  >
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.deepLabel}>Impacto</Text>
            <View style={styles.chipsRow}>
              {NEWS_IMPACT.map((item) => {
                const isActive = newsImpact === item;
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.chip, isActive && { backgroundColor: catInfo?.color ?? "#5A6E8C", borderColor: catInfo?.color ?? "#5A6E8C" }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setNewsImpact((current) => current === item ? "" : item);
                    }}
                  >
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.deepLabel}>Relevância pessoal</Text>
            <View style={styles.chipsRow}>
              {NEWS_RELEVANCE.map((item) => {
                const isActive = newsRelevance === item;
                return (
                  <TouchableOpacity
                    key={item}
                    style={[styles.chip, isActive && { backgroundColor: catInfo?.color ?? "#5A6E8C", borderColor: catInfo?.color ?? "#5A6E8C" }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setNewsRelevance((current) => current === item ? "" : item);
                    }}
                  >
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {deepMode && (
              <View style={styles.deepFields}>
                <TextInput style={styles.textArea} value={newsNote} onChangeText={setNewsNote} placeholder="Nota / reflexão..." placeholderTextColor={theme.taupeLight} multiline textAlignVertical="top" />
              </View>
            )}
          </View>
        );

      case "pc":
        return (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Como usaste o PC?</Text>
            <View style={styles.chipsRow}>
              {PC_TYPES.map((item) => {
                const isActive = pcType === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.chip, isActive && { backgroundColor: catInfo?.color ?? "#7E6EC4", borderColor: catInfo?.color ?? "#7E6EC4" }]}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setPcType((current) => current === item.key ? "" : item.key);
                    }}
                  >
                    <Text style={styles.chipEmoji}>{item.emoji}</Text>
                    <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>{item.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={styles.input}
              value={pcSubCategory}
              onChangeText={setPcSubCategory}
              placeholder={pcType === "gaming" ? "Jogo" : pcType === "trabalho" || pcType === "estudo" ? "No quê?" : pcType === "conteudo" ? "O quê?" : "Detalhe opcional"}
              placeholderTextColor={theme.taupeLight}
            />
            <TextInput
              style={styles.input}
              value={pcDuration}
              onChangeText={setPcDuration}
              placeholder="Duração (minutos)"
              placeholderTextColor={theme.taupeLight}
              keyboardType="number-pad"
            />
            {deepMode && (
              <View style={styles.deepFields}>
                <TextInput style={styles.textArea} value={pcNote} onChangeText={setPcNote} placeholder="Nota opcional..." placeholderTextColor={theme.taupeLight} multiline textAlignVertical="top" />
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

          {renderFirstTimeToggle()}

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
  firstTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.cream,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  firstTimeLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  firstTimeLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  firstTimeLabelActive: {
    color: "#D4A04A",
  },
  mealBlock: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.sand,
    overflow: "hidden",
    backgroundColor: theme.white,
  },
  mealHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  mealEmoji: {
    fontSize: 20,
  },
  mealLabel: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    flex: 1,
  },
  mealFilledBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  mealFilledText: {
    fontSize: 12,
    color: theme.white,
    fontWeight: "700" as const,
  },
  mealChevron: {
    marginLeft: 4,
  },
  mealContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.sand,
    paddingTop: 12,
  },
  mealSubLabel: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
  },
  chipEmoji: {
    fontSize: 14,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  chipLabelActive: {
    color: theme.white,
  },
  dessertRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  objectiveSection: {
    gap: 10,
  },
  objectiveCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: theme.cream,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  objectiveCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  objectiveEmoji: {
    fontSize: 18,
  },
  objectiveLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  objectiveActions: {
    flexDirection: "row",
    gap: 8,
  },
  objectiveActionButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  objectiveActionButtonPositive: {
    backgroundColor: theme.success,
    borderColor: theme.success,
  },
  objectiveActionButtonNegative: {
    backgroundColor: theme.error,
    borderColor: theme.error,
  },
  objectiveActionText: {
    fontSize: 16,
    fontWeight: "800" as const,
    color: theme.taupe,
  },
  objectiveActionTextActive: {
    color: theme.white,
  },
  objectiveWarning: {
    backgroundColor: theme.errorLight,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.error,
  },
  objectiveWarningText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.error,
    lineHeight: 18,
  },
  sleepTimeRow: {
    flexDirection: "row",
    gap: 12,
  },
  sleepTimeBlock: {
    flex: 1,
    gap: 6,
  },
  sleepTimeLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  sleepTimeHint: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  sleepPillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  sleepPill: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
  },
  sleepPillLabel: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.darkBrown,
  },
  sleepPillLabelActive: {
    color: theme.white,
  },
  sleepHoursRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.cream,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  sleepHoursLabel: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  sleepHoursInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sleepHoursValue: {
    fontSize: 22,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    minWidth: 40,
    textAlign: "right" as const,
  },
  sleepHoursUnit: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  sleepBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  sleepBadgeText: {
    fontSize: 12,
    fontWeight: "700" as const,
  },
});
