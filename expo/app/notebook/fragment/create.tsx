import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ArrowRight, ImagePlus, Plus, Sparkles, UserRound, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/constants/colors";
import { FRAGMENT_DURATIONS, FRAGMENT_EMOJI_OPTIONS, FRAGMENT_SENTIMENTS } from "@/constants/notebook";
import FragmentCard from "@/components/FragmentCard";
import { useNotebooks } from "@/providers/NotebookProvider";
import { useProfile } from "@/providers/ProfileProvider";
import { extractDayRegistos } from "@/utils/fragments";
import type { FragmentDuration, FragmentEntry, FragmentSentiment, LinkedRegisto } from "@/types/notebook";

const TOTAL_STEPS = 4;
const STEP_LABELS = ["Essencial", "Narrativa", "Contexto", "Revisão"];

function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function makeFragment(date: string, input: Partial<FragmentEntry>): FragmentEntry {
  return {
    id: makeId(),
    date,
    createdAt: new Date().toISOString(),
    title: input.title ?? "",
    emoji: input.emoji ?? "✨",
    sentiment: input.sentiment ?? "positivo",
    duration: input.duration ?? "momento",
    story: input.story ?? "",
    photos: input.photos ?? [],
    people: input.people ?? [],
    tags: input.tags ?? [],
    linkedRegistos: input.linkedRegistos ?? [],
    coverPhoto: input.coverPhoto,
    dateEnd: input.dateEnd,
    location: input.location,
    locationName: input.locationName,
    timeContext: input.timeContext,
    isFirstTime: input.isFirstTime,
  };
}

export default function FragmentCreateScreen() {
  const { date, fragmentId } = useLocalSearchParams<{ date: string; fragmentId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getOrCreateNotebook, addFragment, updateFragment, customHabits } = useNotebooks();
  const { settings } = useProfile();
  const nb = getOrCreateNotebook(date);
  const scrollRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;
  const stepFade = useRef(new Animated.Value(1)).current;

  const [currentStep, setCurrentStep] = useState(0);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState<FragmentDuration>("momento");
  const [sentiment, setSentiment] = useState<FragmentSentiment>("positivo");
  const [emoji, setEmoji] = useState("✨");
  const [story, setStory] = useState("");
  const [coverPhoto, setCoverPhoto] = useState<string | undefined>();
  const [photos, setPhotos] = useState<string[]>([]);
  const [people, setPeople] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [locationName, setLocationName] = useState("");
  const [timeContext, setTimeContext] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [isFirstTime, setIsFirstTime] = useState(false);
  const [selectedRegistos, setSelectedRegistos] = useState<LinkedRegisto[]>([]);

  const existingFragment = useMemo(
    () => (fragmentId ? nb.fragments?.find((item) => item.id === fragmentId) : undefined),
    [fragmentId, nb.fragments]
  );

  const registoGroups = useMemo(() => extractDayRegistos(nb, customHabits), [nb, customHabits]);

  const fragmentPreview = useMemo(
    () =>
      makeFragment(date, {
        title: title.trim() || "Da um nome a este momento...",
        emoji,
        sentiment,
        duration,
        story: story.trim() || "Conta o que aconteceu...",
        coverPhoto,
        photos,
        people,
        location: location.trim() || undefined,
        locationName: locationName.trim() || undefined,
        timeContext: timeContext.trim() || undefined,
        dateEnd: duration === "capitulo" ? dateEnd.trim() || undefined : undefined,
        tags,
        linkedRegistos: selectedRegistos,
        isFirstTime,
      }),
    [coverPhoto, date, dateEnd, duration, emoji, isFirstTime, location, locationName, people, photos, sentiment, selectedRegistos, story, tags, timeContext, title]
  );

  const selectedSentiment = FRAGMENT_SENTIMENTS.find((item) => item.key === sentiment) ?? FRAGMENT_SENTIMENTS[0];
  const selectedDuration = FRAGMENT_DURATIONS.find((item) => item.key === duration) ?? FRAGMENT_DURATIONS[1];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 54, friction: 9 }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    if (!existingFragment) return;
    setTitle(existingFragment.title);
    setDuration(existingFragment.duration);
    setSentiment(existingFragment.sentiment);
    setEmoji(existingFragment.emoji);
    setStory(existingFragment.story);
    setCoverPhoto(existingFragment.coverPhoto);
    setPhotos(existingFragment.photos);
    setPeople(existingFragment.people);
    setLocation(existingFragment.location ?? "");
    setLocationName(existingFragment.locationName ?? "");
    setTimeContext(existingFragment.timeContext ?? "");
    setDateEnd(existingFragment.dateEnd ?? "");
    setTags(existingFragment.tags);
    setIsFirstTime(Boolean(existingFragment.isFirstTime));
    setSelectedRegistos(existingFragment.linkedRegistos);
  }, [existingFragment]);

  const goToStep = useCallback(
    (next: number) => {
      Animated.timing(stepFade, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
        setCurrentStep(next);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
        Animated.timing(stepFade, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      });
    },
    [stepFade]
  );

  const canAdvance = currentStep === 0 ? title.trim().length > 0 : true;

  const handleNext = useCallback(() => {
    if (currentStep < TOTAL_STEPS - 1) {
      void Haptics.selectionAsync();
      goToStep(currentStep + 1);
    }
  }, [currentStep, goToStep]);

  const handleBack = useCallback(() => {
    if (currentStep > 0) {
      void Haptics.selectionAsync();
      goToStep(currentStep - 1);
    } else {
      router.back();
    }
  }, [currentStep, goToStep, router]);

  const togglePerson = useCallback((name: string) => {
    void Haptics.selectionAsync();
    setPeople((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));
  }, []);

  const toggleRegisto = useCallback((item: LinkedRegisto) => {
    void Haptics.selectionAsync();
    setSelectedRegistos((current) => {
      const sameKey = (a: LinkedRegisto, b: LinkedRegisto) => {
        if (b.type === "habits" && b.entryId) {
          return a.type === "habits" && a.entryId === b.entryId;
        }
        return a.type === b.type && a.entryId === b.entryId && a.label === b.label;
      };
      const exists = current.some((registo) => sameKey(registo, item));
      return exists ? current.filter((registo) => !sameKey(registo, item)) : [...current, item];
    });
  }, []);

  const addTag = useCallback(() => {
    const trimmed = tagsInput.trim();
    if (!trimmed) return;
    setTags((current) => (current.includes(trimmed) ? current : [...current, trimmed]));
    setTagsInput("");
  }, [tagsInput]);

  const removeTag = useCallback((tag: string) => {
    setTags((current) => current.filter((item) => item !== tag));
  }, []);

  const pickImage = useCallback(async (target: "cover" | "gallery") => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permissao necessaria", "Ativa o acesso a fotos para escolher uma imagem.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: target === "cover",
    });
    if (result.canceled || !result.assets[0]?.uri) return;
    const uri = result.assets[0].uri;
    if (target === "cover") {
      setCoverPhoto(uri);
      return;
    }
    setPhotos((current) => (current.length >= 5 ? current : [...current, uri]));
  }, []);

  const handleSave = useCallback(() => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const payload = {
      title: trimmedTitle,
      emoji,
      sentiment,
      duration,
      story: story.trim(),
      coverPhoto,
      photos,
      people,
      location: location.trim() || undefined,
      locationName: locationName.trim() || undefined,
      timeContext: timeContext.trim() || undefined,
      dateEnd: duration === "capitulo" ? dateEnd.trim() || undefined : undefined,
      tags,
      linkedRegistos: selectedRegistos,
      isFirstTime,
    };

    if (fragmentId && existingFragment) {
      updateFragment(date, fragmentId, payload);
    } else {
      addFragment(date, makeFragment(date, payload));
    }
    router.back();
  }, [addFragment, coverPhoto, date, dateEnd, duration, emoji, existingFragment, fragmentId, isFirstTime, location, locationName, people, photos, router, sentiment, selectedRegistos, story, tags, timeContext, title, updateFragment]);

  const isLastStep = currentStep === TOTAL_STEPS - 1;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Animated.View style={[styles.inner, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

          {/* Header */}
          <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
            <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.85} testID="fragment-back">
              <ArrowLeft size={20} color={theme.deepBrown} />
            </TouchableOpacity>
            <View style={styles.headerTitleWrap}>
              <Sparkles size={16} color={selectedSentiment.color} />
              <Text style={styles.headerTitle}>{STEP_LABELS[currentStep]}</Text>
            </View>
            <View style={styles.headerSpacer} />
          </View>

          {/* Barra de progresso */}
          <View style={styles.progressBar}>
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <View
                key={i}
                style={[styles.progressSegment, i <= currentStep && { backgroundColor: selectedSentiment.color }]}
              />
            ))}
          </View>

          {/* Conteudo do passo */}
          <Animated.View style={[{ flex: 1 }, { opacity: stepFade }]}>
            <ScrollView
              ref={scrollRef}
              contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >

              {/* PASSO 0 — Essencial */}
              {currentStep === 0 && (
                <>
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Titulo</Text>
                    <TextInput
                      style={styles.input}
                      value={title}
                      onChangeText={setTitle}
                      placeholder="Da um nome a este momento..."
                      placeholderTextColor={theme.taupeLight}
                      autoFocus
                    />
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Tipo de Duracao</Text>
                    <View style={styles.pillRow}>
                      {FRAGMENT_DURATIONS.map((item) => (
                        <TouchableOpacity
                          key={item.key}
                          style={[styles.pill, duration === item.key && styles.pillSelected]}
                          onPress={() => setDuration(item.key)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.pillText, duration === item.key && styles.pillTextSelected]}>
                            {item.emoji} {item.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <Text style={styles.sectionHint}>{selectedDuration.description}</Text>
                    {duration === "capitulo" ? (
                      <TextInput
                        style={styles.input}
                        value={dateEnd}
                        onChangeText={setDateEnd}
                        placeholder="Data de fim YYYY-MM-DD"
                        placeholderTextColor={theme.taupeLight}
                      />
                    ) : null}
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Sentimento</Text>
                    <View style={styles.pillRow}>
                      {FRAGMENT_SENTIMENTS.map((item) => (
                        <TouchableOpacity
                          key={item.key}
                          style={[
                            styles.pill,
                            { backgroundColor: sentiment === item.key ? item.colorLight : theme.white, borderColor: item.color },
                            sentiment === item.key && styles.pillSelectedStrong,
                          ]}
                          onPress={() => setSentiment(item.key)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.pillText, { color: item.color }]}>
                            {item.emoji} {item.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Emoji</Text>
                    <View style={styles.emojiGrid}>
                      {FRAGMENT_EMOJI_OPTIONS.map((item) => (
                        <TouchableOpacity
                          key={item}
                          style={[styles.emojiChip, emoji === item && styles.emojiChipSelected]}
                          onPress={() => setEmoji(item)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.emojiText}>{item}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </>
              )}

              {/* PASSO 1 — Narrativa */}
              {currentStep === 1 && (
                <>
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Foto de Capa</Text>
                    {coverPhoto ? (
                      <Image source={{ uri: coverPhoto }} style={styles.coverPreview} contentFit="cover" />
                    ) : null}
                    <TouchableOpacity style={styles.actionBtn} onPress={() => void pickImage("cover")} activeOpacity={0.85}>
                      <ImagePlus size={18} color={theme.white} />
                      <Text style={styles.actionBtnText}>{coverPhoto ? "Trocar foto" : "Escolher foto"}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>A Historia</Text>
                    <TextInput
                      style={styles.storyInput}
                      value={story}
                      onChangeText={setStory}
                      placeholder="Conta o que aconteceu..."
                      placeholderTextColor={theme.taupeLight}
                      multiline
                      textAlignVertical="top"
                    />
                  </View>
                </>
              )}

              {/* PASSO 2 — Contexto */}
              {currentStep === 2 && (
                <>
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Detalhes</Text>

                    {settings.contacts.length > 0 && (
                      <View style={styles.subSection}>
                        <Text style={styles.subLabel}>Pessoas</Text>
                        <View style={styles.pillRow}>
                          {settings.contacts.map((contact) => (
                            <TouchableOpacity
                              key={contact}
                              style={[styles.pill, people.includes(contact) && styles.pillSelected]}
                              onPress={() => togglePerson(contact)}
                              activeOpacity={0.8}
                            >
                              <UserRound size={12} color={people.includes(contact) ? theme.white : theme.taupe} />
                              <Text style={[styles.pillText, people.includes(contact) && styles.pillTextSelected]}>
                                {contact}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    )}

                    <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Local" placeholderTextColor={theme.taupeLight} />
                    <TextInput style={styles.input} value={locationName} onChangeText={setLocationName} placeholder="Nome do local" placeholderTextColor={theme.taupeLight} />
                    <TextInput style={styles.input} value={timeContext} onChangeText={setTimeContext} placeholder="23h, depois do jantar" placeholderTextColor={theme.taupeLight} />

                    <View style={styles.photoRow}>
                      <TouchableOpacity style={styles.photoAddBtn} onPress={() => void pickImage("gallery")} activeOpacity={0.85}>
                        <Plus size={16} color={theme.warmBrown} />
                        <Text style={styles.photoAddText}>Adicionar foto</Text>
                      </TouchableOpacity>
                      {photos.map((uri) => (
                        <Image key={uri} source={{ uri }} style={styles.smallPhoto} contentFit="cover" />
                      ))}
                    </View>

                    <View style={styles.tagsRow}>
                      <TextInput
                        style={styles.tagInput}
                        value={tagsInput}
                        onChangeText={setTagsInput}
                        placeholder="#tag"
                        placeholderTextColor={theme.taupeLight}
                        onSubmitEditing={addTag}
                      />
                      <TouchableOpacity style={styles.tagBtn} onPress={addTag} activeOpacity={0.85}>
                        <Text style={styles.tagBtnText}>Adicionar</Text>
                      </TouchableOpacity>
                      {tags.map((tag) => (
                        <TouchableOpacity key={tag} style={styles.tagChip} onPress={() => removeTag(tag)} activeOpacity={0.8}>
                          <Text style={styles.tagChipText}>{tag}</Text>
                          <X size={12} color={theme.white} />
                        </TouchableOpacity>
                      ))}
                    </View>

                    <View style={styles.switchRow}>
                      <Text style={styles.subLabel}>Primeira vez?</Text>
                      <Switch
                        value={isFirstTime}
                        onValueChange={setIsFirstTime}
                        trackColor={{ false: theme.sand, true: theme.goldLight }}
                        thumbColor={theme.white}
                      />
                    </View>
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>+ Registos do dia</Text>
                    {registoGroups.length > 0 ? (
                      registoGroups.map((group) => (
                        <View key={group.category} style={styles.groupBlock}>
                          <Text style={styles.groupTitle}>
                            {group.emoji} {group.label}
                          </Text>
                          <View style={styles.pillRow}>
                            {group.items.map((item) => {
                              const active = selectedRegistos.some((r) => {
                                if (item.type === "habits" && item.entryId) {
                                  return r.type === "habits" && r.entryId === item.entryId;
                                }
                                return r.type === item.type && r.entryId === item.entryId && r.label === item.label;
                              });
                              const pillLabel = item.detailNote ? `${item.label} · ${item.detailNote}` : item.label;
                              return (
                                <TouchableOpacity
                                  key={`${item.type}-${item.entryId ?? item.label}`}
                                  style={[styles.pill, active && styles.registoActive]}
                                  onPress={() => toggleRegisto(item)}
                                  activeOpacity={0.8}
                                >
                                  <Text style={[styles.pillText, active && styles.pillTextSelected]}>
                                    {item.emoji} {pillLabel}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.emptyText}>Nenhum registo encontrado para este dia</Text>
                    )}
                  </View>
                </>
              )}

              {/* PASSO 3 — Revisão */}
              {currentStep === 3 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Preview</Text>
                  <FragmentCard fragment={fragmentPreview} onPress={() => {}} compact />
                  <TouchableOpacity
                    style={[styles.saveBtn, !title.trim() && styles.saveBtnDisabled]}
                    onPress={handleSave}
                    disabled={!title.trim()}
                    activeOpacity={0.88}
                  >
                    <Text style={styles.saveBtnText}>Guardar Fragmento</Text>
                  </TouchableOpacity>
                </View>
              )}

            </ScrollView>
          </Animated.View>

          {/* Navegação inferior (oculta no último passo) */}
          {!isLastStep && (
            <View style={[styles.bottomNav, { paddingBottom: insets.bottom + 12 }]}>
              <TouchableOpacity
                style={[styles.nextBtn, !canAdvance && styles.nextBtnDisabled]}
                onPress={handleNext}
                disabled={!canAdvance}
                activeOpacity={0.85}
              >
                <Text style={styles.nextBtnText}>
                  {currentStep === TOTAL_STEPS - 2 ? "Rever" : "Seguinte"}
                </Text>
                <ArrowRight size={18} color={theme.white} />
              </TouchableOpacity>
            </View>
          )}

        </Animated.View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.marble },
  inner: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: theme.cream, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.sand },
  headerTitleWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerTitle: { fontSize: 18, fontWeight: "700" as const, color: theme.deepBrown },
  headerSpacer: { width: 40 },
  progressBar: { flexDirection: "row", gap: 6, paddingHorizontal: 20, marginBottom: 16 },
  progressSegment: { flex: 1, height: 4, borderRadius: 99, backgroundColor: theme.sand },
  scrollContent: { paddingHorizontal: 20, gap: 18, paddingTop: 8 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: "700" as const, color: theme.deepBrown },
  input: { backgroundColor: theme.white, borderRadius: 16, padding: 14, fontSize: 15, color: theme.deepBrown, borderWidth: 1, borderColor: theme.sand },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand },
  pillSelected: { backgroundColor: theme.deepBrown, borderColor: theme.deepBrown },
  pillSelectedStrong: { borderWidth: 1.5 },
  pillText: { fontSize: 12, fontWeight: "700" as const, color: theme.deepBrown },
  pillTextSelected: { color: theme.white },
  coverPreview: { width: "100%", height: 180, borderRadius: 18, backgroundColor: theme.cream },
  actionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: theme.warmBrown, borderRadius: 16, paddingVertical: 14 },
  actionBtnText: { fontSize: 14, fontWeight: "700" as const, color: theme.white },
  emojiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  emojiChip: { width: 46, height: 46, borderRadius: 14, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand, alignItems: "center", justifyContent: "center" },
  emojiChipSelected: { backgroundColor: theme.cream, borderColor: theme.gold },
  emojiText: { fontSize: 22 },
  storyInput: { minHeight: 150, backgroundColor: theme.white, borderRadius: 16, padding: 14, fontSize: 15, color: theme.deepBrown, borderWidth: 1, borderColor: theme.sand, lineHeight: 22 },
  subSection: { gap: 8 },
  subLabel: { fontSize: 13, fontWeight: "700" as const, color: theme.warmBrown },
  photoRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  photoAddBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: theme.cream, borderWidth: 1, borderColor: theme.sand },
  photoAddText: { fontSize: 13, fontWeight: "700" as const, color: theme.warmBrown },
  smallPhoto: { width: 54, height: 54, borderRadius: 12, backgroundColor: theme.cream },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  tagInput: { minWidth: 90, flexGrow: 1, backgroundColor: theme.white, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: theme.sand, color: theme.deepBrown },
  tagBtn: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: theme.gold },
  tagBtnText: { fontSize: 13, fontWeight: "700" as const, color: theme.white },
  tagChip: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: theme.deepBrown },
  tagChipText: { fontSize: 12, fontWeight: "700" as const, color: theme.white },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 4 },
  groupBlock: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand },
  groupTitle: { fontSize: 13, fontWeight: "700" as const, color: theme.deepBrown },
  emptyText: { fontSize: 13, color: theme.taupe, fontStyle: "italic" as const },
  registoActive: { backgroundColor: theme.goldLight, borderColor: theme.gold },
  saveBtn: { marginTop: 6, backgroundColor: theme.deepBrown, borderRadius: 18, paddingVertical: 16, alignItems: "center" },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { fontSize: 16, fontWeight: "700" as const, color: theme.white },
  sectionHint: { fontSize: 12, color: theme.taupe, marginTop: -2 },
  bottomNav: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.sand, backgroundColor: theme.marble },
  nextBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: theme.deepBrown, borderRadius: 18, paddingVertical: 16 },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { fontSize: 16, fontWeight: "700" as const, color: theme.white },
});
