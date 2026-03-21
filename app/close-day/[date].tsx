import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, BookOpen, Check } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { CATEGORY_COLOR_MAP, DAY_TAGS_PREDEFINED } from "@/constants/notebook";
import RatingStars from "@/components/RatingStars";
import { useNotebooks } from "@/providers/NotebookProvider";
import { useProfile } from "@/providers/ProfileProvider";
import { formatDisplayDate } from "@/utils/date";

const GUIDED_PROMPTS = [
  "O que aprendeste hoje?",
  "O que farias melhor amanha?",
  "Algo que te surpreendeu?",
];

const RATING_BG_COLORS = [
  "transparent",
  "#F5E0E0",
  "#F5EFD8",
  "#F5EDE0",
  "#E4F0E8",
  "#DFF0EC",
];

export default function CloseDayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, closeDay } = useNotebooks();
  const { settings } = useProfile();
  const nb = getOrCreateNotebook(date);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const bookScale = useRef(new Animated.Value(0.84)).current;
  const pageAnims = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;
  const coverAnim = useRef(new Animated.Value(0)).current;
  const messageOpacity = useRef(new Animated.Value(0)).current;

  const [comment, setComment] = useState(nb.closedComment ?? "");
  const [rating, setRating] = useState(nb.dayRating);
  const [selectedMoments, setSelectedMoments] = useState<string[]>(
    nb.keyMoments ?? nb.timeline.filter((entry) => entry.isHighlight).map((entry) => entry.id)
  );
  const [selectedDayTags, setSelectedDayTags] = useState<string[]>(nb.dayTags ?? []);
  const [guidedStep, setGuidedStep] = useState(0);
  const [guidedAnswers, setGuidedAnswers] = useState<string[]>(["", "", ""]);
  const [showClosingOverlay, setShowClosingOverlay] = useState(false);

  const timeline = nb.timeline ?? [];
  const dayTagOptions = [
    ...DAY_TAGS_PREDEFINED.map((tag) => ({
      key: tag.key,
      label: tag.label,
      emoji: tag.emoji,
      value: tag.label,
    })),
    ...settings.customDayTags
      .filter((tag) => !DAY_TAGS_PREDEFINED.some((predefined) => predefined.label === tag))
      .map((tag) => ({ key: tag, label: tag, emoji: "🏷️", value: tag })),
  ];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 50, friction: 9 }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  const selectedDayEmoji =
    dayTagOptions.find((tag) => tag.value === selectedDayTags[0])?.emoji ?? "📖";

  const answeredPrompts = guidedAnswers
    .map((answer, index) => ({ prompt: GUIDED_PROMPTS[index], answer: answer.trim() }))
    .filter((item) => item.answer.length > 0);

  const toggleMoment = useCallback((id: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMoments((prev) => (prev.includes(id) ? prev.filter((momentId) => momentId !== id) : [...prev, id]));
  }, []);

  const toggleDayTag = useCallback((tag: string) => {
    void Haptics.selectionAsync();
    setSelectedDayTags((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  }, []);

  const updateGuidedAnswer = useCallback((text: string) => {
    setGuidedAnswers((prev) => prev.map((answer, index) => (index === guidedStep ? text : answer)));
  }, [guidedStep]);

  const handleAdvancePrompt = useCallback(() => {
    void Haptics.selectionAsync();
    setGuidedStep((prev) => Math.min(prev + 1, GUIDED_PROMPTS.length));
  }, []);

  const resetClosingAnimation = useCallback(() => {
    overlayOpacity.setValue(0);
    bookScale.setValue(0.84);
    pageAnims.forEach((anim) => anim.setValue(0));
    coverAnim.setValue(0);
    messageOpacity.setValue(0);
  }, [bookScale, coverAnim, messageOpacity, overlayOpacity, pageAnims]);

  const runClosingAnimation = useCallback(() => {
    resetClosingAnimation();
    setShowClosingOverlay(true);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(overlayOpacity, { toValue: 1, duration: 260, useNativeDriver: true }),
        Animated.spring(bookScale, { toValue: 1, useNativeDriver: true, tension: 45, friction: 8 }),
      ]),
      Animated.stagger(
        140,
        pageAnims.map((anim) => Animated.timing(anim, { toValue: 1, duration: 240, useNativeDriver: true }))
      ),
      Animated.timing(coverAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(messageOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(1200),
    ]).start(() => {
      setShowClosingOverlay(false);
      router.replace("/(tabs)/registo");
    });
  }, [bookScale, coverAnim, messageOpacity, overlayOpacity, pageAnims, resetClosingAnimation, router]);

  const handleSave = useCallback(() => {
    const guidedReflection = answeredPrompts
      .map((item) => `${item.prompt}\n${item.answer}`)
      .join("\n\n");
    const finalComment = [comment.trim(), guidedReflection].filter(Boolean).join("\n\n");

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeDay(date, {
      comment: finalComment,
      rating,
      keyMoments: selectedMoments,
      photos: nb.photos ?? [],
      dayTags: selectedDayTags,
    });
    runClosingAnimation();
  }, [answeredPrompts, closeDay, comment, date, nb.photos, rating, runClosingAnimation, selectedDayTags, selectedMoments]);

  const bgColor = rating > 0 ? RATING_BG_COLORS[rating] : theme.marble;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: bgColor }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Animated.View style={[styles.inner, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="close-day-back">
              <ArrowLeft size={22} color={theme.deepBrown} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <BookOpen size={20} color={theme.warmBrown} />
              <Text style={styles.headerTitle}>Fechar o Dia</Text>
            </View>
            <View style={styles.headerRight} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.dateCard}>
              <Text style={styles.dateEmoji}>{selectedDayEmoji}</Text>
              <Text style={styles.dateText}>{formatDisplayDate(date)}</Text>
            </View>

            {timeline.filter((e) => e.time || e.dayPart).length > 0 && (
              <View style={styles.timelineCard}>
                <View style={styles.timelineCardHeader}>
                  <Text style={styles.timelineCardTitle}>Timeline do dia</Text>
                  <TouchableOpacity onPress={() => router.push(`/timeline-day/${date}` as any)}>
                    <Text style={styles.timelineCardEdit}>Reorganizar</Text>
                  </TouchableOpacity>
                </View>
                {timeline
                  .filter((e) => e.time || e.dayPart)
                  .slice(0, 4)
                  .map((entry) => {
                    const color = CATEGORY_COLOR_MAP[entry.category];
                    return (
                      <View key={entry.id} style={styles.timelineCardEntry}>
                        <Text style={styles.timelineCardEntryEmoji}>{entry.emoji ?? color?.emoji ?? "📌"}</Text>
                        <Text style={styles.timelineCardEntryTitle} numberOfLines={1}>{entry.title}</Text>
                        {entry.time ? <Text style={styles.timelineCardEntryTime}>{entry.time.slice(0, 2)}h</Text> : null}
                      </View>
                    );
                  })}
                {timeline.filter((e) => e.time || e.dayPart).length > 4 && (
                  <Text style={styles.timelineCardMore}>+{timeline.filter((e) => e.time || e.dayPart).length - 4} mais</Text>
                )}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Como foi o teu dia?</Text>
              <View style={styles.ratingCard}>
                <RatingStars
                  rating={rating}
                  onRate={(value) => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setRating(value);
                  }}
                  size={36}
                />
                {rating > 0 ? (
                  <Text style={styles.ratingLabel}>
                    {["", "Dificil", "Meh", "Okay", "Bom", "Incrivel"][rating]}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Comentario final</Text>
              <TextInput
                style={styles.commentInput}
                value={comment}
                onChangeText={setComment}
                placeholder="Reflexao sobre o dia..."
                placeholderTextColor={theme.taupeLight}
                multiline
                textAlignVertical="top"
                testID="close-day-comment"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Perguntas guiadas</Text>
              <Text style={styles.sectionHint}>Podes saltar ou responder uma de cada vez</Text>
              {guidedStep < GUIDED_PROMPTS.length ? (
                <View style={styles.guidedCard}>
                  <View style={styles.guidedHeader}>
                    <Text style={styles.guidedStepText}>
                      Prompt {guidedStep + 1} de {GUIDED_PROMPTS.length}
                    </Text>
                    <TouchableOpacity onPress={handleAdvancePrompt} activeOpacity={0.85}>
                      <Text style={styles.guidedSkipText}>Saltar</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.guidedPrompt}>{GUIDED_PROMPTS[guidedStep]}</Text>
                  <TextInput
                    style={styles.guidedInput}
                    value={guidedAnswers[guidedStep]}
                    onChangeText={updateGuidedAnswer}
                    placeholder="Escreve se te apetecer..."
                    placeholderTextColor={theme.taupeLight}
                    multiline
                    textAlignVertical="top"
                  />
                  <TouchableOpacity style={styles.guidedButton} onPress={handleAdvancePrompt} activeOpacity={0.86}>
                    <Text style={styles.guidedButtonText}>
                      {guidedStep === GUIDED_PROMPTS.length - 1 ? "Concluir prompts" : "Proxima pergunta"}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.guidedDoneCard}>
                  <Text style={styles.guidedDoneTitle}>Prompts concluidos</Text>
                  <Text style={styles.guidedDoneText}>
                    As respostas preenchidas vao ser anexadas ao comentario final.
                  </Text>
                </View>
              )}

              {answeredPrompts.length > 0 ? (
                <View style={styles.guidedAnswersList}>
                  {answeredPrompts.map((item) => (
                    <View key={item.prompt} style={styles.guidedAnswerCard}>
                      <Text style={styles.guidedAnswerPrompt}>{item.prompt}</Text>
                      <Text style={styles.guidedAnswerText}>{item.answer}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Como foi este dia?</Text>
              <Text style={styles.sectionHint}>Escolhe as tags que melhor resumem o dia</Text>
              <View style={styles.dayTagsWrap}>
                {dayTagOptions.map((tag) => {
                  const isSelected = selectedDayTags.includes(tag.value);
                  return (
                    <TouchableOpacity
                      key={tag.key}
                      style={[styles.dayTagPill, isSelected && styles.dayTagPillSelected]}
                      onPress={() => toggleDayTag(tag.value)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.dayTagEmoji}>{tag.emoji}</Text>
                      <Text style={[styles.dayTagText, isSelected && styles.dayTagTextSelected]}>
                        {tag.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {timeline.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Momentos-chave</Text>
                <Text style={styles.sectionHint}>Seleciona os momentos mais marcantes</Text>
                <View style={styles.momentsList}>
                  {timeline.map((entry) => {
                    const catColors = CATEGORY_COLOR_MAP[entry.category];
                    const isSelected = selectedMoments.includes(entry.id);
                    return (
                      <TouchableOpacity
                        key={entry.id}
                        style={[
                          styles.momentCard,
                          isSelected && {
                            borderColor: catColors?.color ?? theme.warmBrown,
                            borderWidth: 2,
                            backgroundColor: catColors?.colorLight ?? theme.cream,
                          },
                        ]}
                        onPress={() => toggleMoment(entry.id)}
                        activeOpacity={0.76}
                      >
                        <View style={[styles.momentDot, { backgroundColor: catColors?.color ?? theme.warmBrown }]} />
                        <View style={styles.momentInfo}>
                          <Text style={styles.momentTime}>{entry.time || "Sem hora"}</Text>
                          <Text style={styles.momentTitle}>{entry.title}</Text>
                        </View>
                        {isSelected ? (
                          <View style={[styles.momentCheck, { backgroundColor: catColors?.color ?? theme.warmBrown }]}>
                            <Check size={12} color={theme.white} strokeWidth={3} />
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.closeBtn, (rating === 0 || showClosingOverlay) && styles.closeBtnDisabled]}
              onPress={handleSave}
              disabled={rating === 0 || showClosingOverlay}
              testID="close-day-save"
            >
              <BookOpen size={20} color={theme.white} />
              <Text style={styles.closeBtnText}>Fechar o Caderno do Dia</Text>
            </TouchableOpacity>

            {nb.isClosed ? (
              <View style={styles.alreadyClosedBadge}>
                <Text style={styles.alreadyClosedText}>Este dia ja foi fechado</Text>
              </View>
            ) : null}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>

      {showClosingOverlay ? (
        <Animated.View style={[styles.closingOverlay, { opacity: overlayOpacity }]}>
          <Animated.View style={[styles.bookContainer, { transform: [{ scale: bookScale }] }]}>
            <View style={styles.bookShadow} />
            <View style={styles.bookBase}>
              <View style={styles.bookSpine} />
              <View style={styles.bookPagesArea}>
                {pageAnims.map((anim, index) => (
                  <Animated.View
                    key={`page-${index}`}
                    style={[
                      styles.bookPage,
                      {
                        right: 22 + index * 10,
                        transform: [
                          {
                            rotateY: anim.interpolate({
                              inputRange: [0, 1],
                              outputRange: ["0deg", "-82deg"],
                            }),
                          },
                        ],
                        opacity: anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 0.24],
                        }),
                      },
                    ]}
                  />
                ))}
                <Animated.View
                  style={[
                    styles.bookCover,
                    {
                      transform: [
                        {
                          rotateY: coverAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: ["0deg", "-108deg"],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <Text style={styles.bookCoverEmoji}>{selectedDayEmoji}</Text>
                  <Text style={styles.bookCoverTitle}>Dia registado</Text>
                </Animated.View>
              </View>
            </View>
          </Animated.View>

          <Animated.View style={[styles.overlayMessage, { opacity: messageOpacity }]}>
            <Text style={styles.overlayTitle}>Dia registado</Text>
            <Text style={styles.overlayText}>
              O caderno fechou, os destaques ficaram marcados e a capa do dia foi atualizada.
            </Text>
          </Animated.View>
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  headerTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  headerRight: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
  dateCard: {
    alignItems: "center",
    backgroundColor: theme.white,
    borderRadius: 20,
    paddingVertical: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 8,
  },
  dateEmoji: {
    fontSize: 36,
  },
  dateText: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  section: {
    marginBottom: 24,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  sectionHint: {
    fontSize: 13,
    color: theme.taupe,
    marginTop: -6,
  },
  ratingCard: {
    alignItems: "center",
    backgroundColor: theme.white,
    borderRadius: 20,
    paddingVertical: 28,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 12,
  },
  ratingLabel: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: theme.warmBrown,
  },
  commentInput: {
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    color: theme.deepBrown,
    minHeight: 120,
    borderWidth: 1,
    borderColor: theme.sand,
    lineHeight: 22,
  },
  guidedCard: {
    backgroundColor: theme.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 12,
  },
  guidedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  guidedStepText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.6,
  },
  guidedSkipText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.warmBrown,
  },
  guidedPrompt: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  guidedInput: {
    minHeight: 92,
    backgroundColor: theme.marbleLight,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    lineHeight: 21,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  guidedButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: theme.deepBrown,
  },
  guidedButtonText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.white,
  },
  guidedDoneCard: {
    backgroundColor: theme.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.sand,
    gap: 6,
  },
  guidedDoneTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  guidedDoneText: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.taupe,
  },
  guidedAnswersList: {
    gap: 8,
  },
  guidedAnswerCard: {
    backgroundColor: theme.cream,
    borderRadius: 14,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  guidedAnswerPrompt: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.warmBrown,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  guidedAnswerText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.deepBrown,
  },
  dayTagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  dayTagPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: theme.white,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  dayTagPillSelected: {
    backgroundColor: theme.deepBrown,
    borderColor: theme.deepBrown,
  },
  dayTagEmoji: {
    fontSize: 15,
  },
  dayTagText: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.darkBrown,
  },
  dayTagTextSelected: {
    color: theme.white,
  },
  momentsList: {
    gap: 8,
  },
  momentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  momentDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  momentInfo: {
    flex: 1,
  },
  momentTime: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: theme.taupe,
    fontVariant: ["tabular-nums"],
  },
  momentTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
    marginTop: 2,
  },
  momentCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: theme.deepBrown,
    borderRadius: 18,
    paddingVertical: 18,
    marginTop: 8,
  },
  closeBtnDisabled: {
    opacity: 0.4,
  },
  closeBtnText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.white,
  },
  alreadyClosedBadge: {
    alignItems: "center",
    marginTop: 16,
    backgroundColor: theme.successLight,
    borderRadius: 12,
    paddingVertical: 12,
  },
  alreadyClosedText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.success,
  },
  closingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(41,31,24,0.82)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  bookContainer: {
    width: 280,
    alignItems: "center",
    marginBottom: 28,
  },
  bookShadow: {
    position: "absolute",
    bottom: 0,
    width: 220,
    height: 24,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  bookBase: {
    width: 250,
    height: 188,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: theme.marbleLight,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: theme.sandDark,
  },
  bookSpine: {
    width: 18,
    backgroundColor: theme.sandDark,
  },
  bookPagesArea: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  bookPage: {
    position: "absolute",
    top: 22,
    bottom: 22,
    width: 160,
    borderRadius: 16,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  bookCover: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: theme.deepBrown,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: theme.sandDark,
  },
  bookCoverEmoji: {
    fontSize: 38,
  },
  bookCoverTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: theme.white,
  },
  overlayMessage: {
    alignItems: "center",
    gap: 8,
  },
  overlayTitle: {
    fontSize: 24,
    fontWeight: "800" as const,
    color: theme.white,
  },
  overlayText: {
    fontSize: 14,
    lineHeight: 21,
    color: "rgba(255,255,255,0.82)",
    textAlign: "center" as const,
  },
  timelineCard: {
    backgroundColor: theme.white,
    borderRadius: 18,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  timelineCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timelineCardTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  timelineCardEdit: {
    fontSize: 13,
    color: theme.warmBrown,
    fontWeight: "600" as const,
  },
  timelineCardEntry: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  timelineCardEntryEmoji: {
    fontSize: 16,
  },
  timelineCardEntryTitle: {
    flex: 1,
    fontSize: 14,
    color: theme.deepBrown,
  },
  timelineCardEntryTime: {
    fontSize: 12,
    color: theme.taupe,
    fontWeight: "600" as const,
  },
  timelineCardMore: {
    fontSize: 13,
    color: theme.taupe,
    textAlign: "center" as const,
    paddingTop: 4,
  },
});
