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
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { ArrowLeft, Plus, X, Search } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { MULTIMEDIA_TYPES, MULTIMEDIA_PARAMS } from "@/constants/notebook";
import { MultimediaEntry } from "@/types/notebook";
import RatingStars from "@/components/RatingStars";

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

const OMDB_API_KEY = process.env.EXPO_PUBLIC_OMDB_API_KEY ?? process.env.EXPO_PUBLIC_WATCHMODE_API_KEY;
const OMDB_TITLE_TYPES: Record<MultimediaEntry["type"], "movie" | "series" | null> = {
  movie: "movie",
  series: "series",
  podcast: null,
  book: null,
};

function getOmdbPosterUrl(poster?: string) {
  if (!poster || poster === "N/A") {
    return undefined;
  }

  return poster;
}

function ExistingEntry({ entry }: { entry: MultimediaEntry }) {
  const typeInfo = MULTIMEDIA_TYPES.find((t) => t.key === entry.type);
  return (
    <View style={styles.entryCard}>
      <View style={styles.entryHeader}>
        {entry.posterUrl ? (
          <Image source={{ uri: entry.posterUrl }} style={styles.posterThumb} contentFit="cover" />
        ) : (
          <Text style={styles.entryEmoji}>{typeInfo?.icon ?? "🎬"}</Text>
        )}
        <View style={styles.entryInfo}>
          <Text style={styles.entryTitle}>{entry.title}</Text>
          <Text style={styles.entryType}>{typeInfo?.label}</Text>
        </View>
        <View style={styles.entryRating}>
          <RatingStars rating={entry.rating} size={14} />
        </View>
      </View>
      {entry.withWho && (
        <Text style={styles.entryDetail}>Com: {entry.withWho}</Text>
      )}
      {entry.where && (
        <Text style={styles.entryDetail}>Onde: {entry.where}</Text>
      )}
      {entry.note && (
        <Text style={styles.entryNote}>{entry.note}</Text>
      )}
    </View>
  );
}

export default function MultimediaPage() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, addMultimedia } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [isAdding, setIsAdding] = useState(false);
  const [selectedType, setSelectedType] = useState<MultimediaEntry["type"]>("movie");
  const [title, setTitle] = useState("");
  const [withWho, setWithWho] = useState("");
  const [where, setWhere] = useState("");
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState("");
  const [paramRatings, setParamRatings] = useState<Record<string, number>>({});
  const [posterUrl, setPosterUrl] = useState<string | undefined>(undefined);

  const [searchResults, setSearchResults] = useState<OmdbSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supportsOmdbSearch = useMemo(() => OMDB_TITLE_TYPES[selectedType] !== null, [selectedType]);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const searchOmdb = useCallback(async (query: string) => {
    const trimmedQuery = query.trim();
    const omdbType = OMDB_TITLE_TYPES[selectedType];

    console.log("[Multimedia] Starting OMDb search", {
      selectedType,
      trimmedQuery,
      omdbType,
      hasApiKey: Boolean(OMDB_API_KEY),
    });

    if (!OMDB_API_KEY) {
      setSearchError("Falta a OMDb API key. Adiciona EXPO_PUBLIC_OMDB_API_KEY nas env variables e reabre a app.");
      setSearchResults([]);
      setShowResults(false);
      setHasSearched(false);
      return;
    }

    if (!trimmedQuery || !omdbType) {
      setSearchError(null);
      setSearchResults([]);
      setShowResults(false);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      const params = new URLSearchParams({
        apikey: OMDB_API_KEY,
        s: trimmedQuery,
        type: omdbType,
        page: "1",
      });
      const url = `https://www.omdbapi.com/?${params.toString()}`;
      console.log("[Multimedia] Fetching OMDb URL", url.replace(OMDB_API_KEY, "***"));
      const res = await fetch(url);

      if (!res.ok) {
        const errorText = await res.text();
        console.error("[Multimedia] OMDb bad response", res.status, errorText);
        throw new Error(`OMDb request failed with status ${res.status}`);
      }

      const data = (await res.json()) as OmdbSearchResponse;

      if (data.Response === "False") {
        console.error("[Multimedia] OMDb logical error", data.Error);
        throw new Error(data.Error ?? "Não foi possível pesquisar na OMDb.");
      }

      const results = data.Search?.slice(0, 6) ?? [];
      setSearchResults(results);
      setShowResults(results.length > 0);
      console.log("[Multimedia] OMDb search returned", results.length, "results");

      if (results.length === 0) {
        setSearchError("Sem resultados para esta pesquisa.");
      }
    } catch (err) {
      console.error("[Multimedia] OMDb search error:", err);
      const rawMessage = err instanceof Error ? err.message : "Não foi possível pesquisar agora.";
      const message = rawMessage.includes("Invalid API key")
        ? "A OMDb API key parece inválida. Confirma o valor e reabre a app."
        : rawMessage;
      setSearchResults([]);
      setShowResults(false);
      setSearchError(message);
    } finally {
      setIsSearching(false);
    }
  }, [selectedType]);

  const handleTitleChange = useCallback((text: string) => {
    setTitle(text);
    setSearchError(null);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    if (text.trim().length >= 2 && supportsOmdbSearch) {
      searchTimeout.current = setTimeout(() => searchOmdb(text), 500);
    } else {
      setSearchResults([]);
      setShowResults(false);
      setHasSearched(false);
    }
  }, [searchOmdb, supportsOmdbSearch]);

  const handleSelectResult = useCallback((result: OmdbSearchResult) => {
    setTitle(result.Title);
    setPosterUrl(getOmdbPosterUrl(result.Poster));
    setShowResults(false);
    setSearchResults([]);
    setSearchError(null);
    setHasSearched(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const resetForm = useCallback(() => {
    setTitle("");
    setWithWho("");
    setWhere("");
    setRating(0);
    setNote("");
    setParamRatings({});
    setPosterUrl(undefined);
    setSearchResults([]);
    setShowResults(false);
    setSearchError(null);
    setHasSearched(false);
    setIsAdding(false);
  }, []);

  const handleSave = useCallback(() => {
    if (!title.trim()) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const entry: MultimediaEntry = {
      id: Date.now().toString(),
      type: selectedType,
      title: title.trim(),
      posterUrl,
      withWho: withWho.trim() || undefined,
      where: where.trim() || undefined,
      rating,
      ratings: Object.keys(paramRatings).length > 0
        ? {
            acting: paramRatings.acting,
            artDirection: paramRatings.artDirection,
            plotTwist: paramRatings.plotTwist,
            narrative: paramRatings.narrative,
            soundtrack: paramRatings.soundtrack,
          }
        : undefined,
      note: note.trim() || undefined,
    };
    addMultimedia(date, entry);
    resetForm();
  }, [date, selectedType, title, posterUrl, withWho, where, rating, paramRatings, note, addMultimedia, resetForm]);

  const handleParamRating = useCallback((key: string, value: number) => {
    setParamRatings((prev) => ({ ...prev, [key]: value }));
  }, []);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="back">
              <ArrowLeft size={22} color={theme.deepBrown} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerIcon}>🎬</Text>
              <Text style={styles.headerTitle}>Média</Text>
            </View>
            <TouchableOpacity
              style={[styles.addBtn, isAdding && styles.addBtnActive]}
              onPress={() => (isAdding ? resetForm() : setIsAdding(true))}
              testID="add-media"
            >
              {isAdding ? (
                <X size={20} color={theme.deepBrown} />
              ) : (
                <Plus size={20} color={theme.white} />
              )}
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {isAdding && (
              <View style={styles.form}>
                <Text style={styles.formTitle}>Novo registo</Text>

                <View style={styles.typeRow}>
                  {MULTIMEDIA_TYPES.map((t) => (
                    <TouchableOpacity
                      key={t.key}
                      style={[styles.typeChip, selectedType === t.key && styles.typeChipActive]}
                      onPress={() => {
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSelectedType(t.key);
                        setPosterUrl(undefined);
                        setSearchResults([]);
                        setShowResults(false);
                      }}
                    >
                      <Text style={styles.typeEmoji}>{t.icon}</Text>
                      <Text style={[styles.typeLabel, selectedType === t.key && styles.typeLabelActive]}>
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.titleInputContainer}>
                  <View style={styles.titleInputRow}>
                    {posterUrl && (
                      <Image source={{ uri: posterUrl }} style={styles.posterPreview} contentFit="cover" />
                    )}
                    <View style={styles.titleInputWrap}>
                      <View style={styles.searchInputRow}>
                        <Search size={16} color={theme.taupe} />
                        <TextInput
                          style={styles.searchInput}
                          value={title}
                          onChangeText={handleTitleChange}
                          placeholder={supportsOmdbSearch ? "Procurar título..." : "Título"}
                          placeholderTextColor={theme.taupeLight}
                          autoCapitalize="sentences"
                          autoCorrect={false}
                          testID="media-title"
                        />
                        {isSearching && <ActivityIndicator size="small" color={theme.warmBrown} />}
                      </View>
                    </View>
                  </View>

                  {!OMDB_API_KEY && supportsOmdbSearch && (
                    <View style={styles.searchFeedbackBox}>
                      <Text style={styles.searchFeedbackText}>
                        A key da OMDb não está disponível nesta sessão. Adiciona EXPO_PUBLIC_OMDB_API_KEY e reabre a app.
                      </Text>
                    </View>
                  )}

                  {searchError && title.trim().length >= 2 && supportsOmdbSearch && (
                    <View style={styles.searchFeedbackBox}>
                      <Text style={styles.searchFeedbackText}>{searchError}</Text>
                    </View>
                  )}

                  {showResults && searchResults.length > 0 && (
                    <View style={styles.searchResults}>
                      {searchResults.map((result, index) => (
                        <TouchableOpacity
                          key={result.imdbID}
                          style={[
                            styles.searchResultItem,
                            index === searchResults.length - 1 && styles.searchResultItemLast,
                          ]}
                          onPress={() => handleSelectResult(result)}
                          testID={`media-search-result-${result.imdbID}`}
                        >
                          {getOmdbPosterUrl(result.Poster) ? (
                            <Image
                              source={{ uri: getOmdbPosterUrl(result.Poster) }}
                              style={styles.searchPoster}
                              contentFit="cover"
                            />
                          ) : (
                            <View style={styles.searchPosterPlaceholder}>
                              <Text style={styles.searchPosterPlaceholderText}>🎬</Text>
                            </View>
                          )}
                          <View style={styles.searchResultInfo}>
                            <Text style={styles.searchResultTitle} numberOfLines={1}>
                              {result.Title}
                            </Text>
                            <Text style={styles.searchResultYear}>
                              {result.Year ?? ""}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  {hasSearched && !isSearching && searchResults.length === 0 && !searchError && supportsOmdbSearch && title.trim().length >= 2 && (
                    <View style={styles.searchFeedbackBox}>
                      <Text style={styles.searchFeedbackText}>Sem resultados para esta pesquisa.</Text>
                    </View>
                  )}
                </View>

                <View style={styles.inputRow}>
                  <TextInput
                    style={[styles.input, styles.inputHalf]}
                    value={withWho}
                    onChangeText={setWithWho}
                    placeholder="Com quem"
                    placeholderTextColor={theme.taupeLight}
                  />
                  <TextInput
                    style={[styles.input, styles.inputHalf]}
                    value={where}
                    onChangeText={setWhere}
                    placeholder="Onde"
                    placeholderTextColor={theme.taupeLight}
                  />
                </View>

                <View style={styles.ratingSection}>
                  <Text style={styles.ratingLabel}>Nota geral</Text>
                  <RatingStars rating={rating} onRate={setRating} size={28} />
                </View>

                <Text style={styles.paramTitle}>Avaliação detalhada</Text>
                {MULTIMEDIA_PARAMS.map((p) => (
                  <View key={p.key} style={styles.paramRow}>
                    <Text style={styles.paramLabel}>{p.label}</Text>
                    <RatingStars
                      rating={paramRatings[p.key] || 0}
                      onRate={(v) => handleParamRating(p.key, v)}
                      size={18}
                    />
                  </View>
                ))}

                <TextInput
                  style={[styles.input, styles.noteInput]}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Notas adicionais..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />

                <TouchableOpacity
                  style={[styles.saveButton, !title.trim() && styles.saveButtonDisabled]}
                  onPress={handleSave}
                  disabled={!title.trim()}
                  testID="save-media"
                >
                  <Text style={styles.saveButtonText}>Guardar</Text>
                </TouchableOpacity>
              </View>
            )}

            {nb.multimedia.length > 0 && (
              <View style={styles.entriesSection}>
                <Text style={styles.entriesSectionTitle}>
                  {nb.multimedia.length} registo{nb.multimedia.length > 1 ? "s" : ""}
                </Text>
                {nb.multimedia.map((entry) => (
                  <ExistingEntry key={entry.id} entry={entry} />
                ))}
              </View>
            )}

            {nb.multimedia.length === 0 && !isAdding && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>🎬</Text>
                <Text style={styles.emptyText}>Nenhum registo de média</Text>
                <Text style={styles.emptySubtext}>Toca no + para adicionar</Text>
              </View>
            )}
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
  inner: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIcon: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.warmBrown,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnActive: {
    backgroundColor: theme.cream,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  form: {
    backgroundColor: theme.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    marginBottom: 16,
  },
  typeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  typeChip: {
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
    gap: 4,
  },
  typeChipActive: {
    backgroundColor: theme.warmBrown,
    borderColor: theme.warmBrown,
  },
  typeEmoji: {
    fontSize: 20,
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  typeLabelActive: {
    color: theme.white,
  },
  titleInputContainer: {
    marginBottom: 10,
  },
  titleInputRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  posterPreview: {
    width: 52,
    height: 72,
    borderRadius: 8,
  },
  titleInputWrap: {
    flex: 1,
  },
  searchInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.marbleLight,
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
  searchFeedbackBox: {
    backgroundColor: theme.cream,
    borderRadius: 12,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  searchFeedbackText: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.darkBrown,
  },
  searchResults: {
    backgroundColor: theme.white,
    borderRadius: 12,
    marginTop: 6,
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
  searchResultItemLast: {
    borderBottomWidth: 0,
  },
  searchPoster: {
    width: 36,
    height: 52,
    borderRadius: 6,
  },
  searchPosterPlaceholder: {
    width: 36,
    height: 52,
    borderRadius: 6,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  searchPosterPlaceholderText: {
    fontSize: 16,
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
    marginTop: 2,
  },
  input: {
    backgroundColor: theme.marbleLight,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: "row",
    gap: 10,
  },
  inputHalf: {
    flex: 1,
  },
  ratingSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    marginBottom: 8,
  },
  ratingLabel: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  paramTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    marginBottom: 10,
    marginTop: 4,
  },
  paramRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.marbleDark,
  },
  paramLabel: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: theme.darkBrown,
  },
  noteInput: {
    minHeight: 70,
    marginTop: 12,
  },
  saveButton: {
    backgroundColor: theme.warmBrown,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 16,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.white,
  },
  entriesSection: {
    gap: 10,
  },
  entriesSectionTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.taupe,
    marginBottom: 4,
  },
  entryCard: {
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  entryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  posterThumb: {
    width: 44,
    height: 64,
    borderRadius: 8,
  },
  entryEmoji: {
    fontSize: 28,
  },
  entryInfo: {
    flex: 1,
  },
  entryTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  entryType: {
    fontSize: 12,
    color: theme.taupe,
  },
  entryRating: {
    marginLeft: "auto" as const,
  },
  entryDetail: {
    fontSize: 13,
    color: theme.darkBrown,
    marginTop: 8,
  },
  entryNote: {
    fontSize: 13,
    color: theme.taupe,
    marginTop: 6,
    fontStyle: "italic" as const,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  emptySubtext: {
    fontSize: 13,
    color: theme.taupe,
  },
});
