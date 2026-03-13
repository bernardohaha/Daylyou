import React, { useState, useCallback, useRef, useEffect } from "react";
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
import { ArrowLeft, Check, BookOpen } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { CATEGORY_COLOR_MAP } from "@/constants/notebook";
import { formatDisplayDate } from "@/utils/date";
import RatingStars from "@/components/RatingStars";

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
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  const [comment, setComment] = useState(nb.closedComment ?? "");
  const [rating, setRating] = useState(nb.dayRating);
  const [selectedMoments, setSelectedMoments] = useState<string[]>(nb.keyMoments ?? []);

  const timeline = nb.timeline ?? [];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 50, friction: 9 }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  const toggleMoment = useCallback((id: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMoments((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  }, []);

  const handleSave = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeDay(date, {
      comment: comment.trim(),
      rating,
      keyMoments: selectedMoments,
      photos: nb.photos ?? [],
    });
    router.back();
  }, [date, comment, rating, selectedMoments, nb.photos, closeDay, router]);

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
              <Text style={styles.dateEmoji}>📖</Text>
              <Text style={styles.dateText}>{formatDisplayDate(date)}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Como foi o teu dia?</Text>
              <View style={styles.ratingCard}>
                <RatingStars rating={rating} onRate={(r) => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setRating(r); }} size={36} />
                {rating > 0 && (
                  <Text style={styles.ratingLabel}>
                    {["", "Difícil", "Meh", "Okay", "Bom", "Incrível"][rating]}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Comentário final</Text>
              <TextInput
                style={styles.commentInput}
                value={comment}
                onChangeText={setComment}
                placeholder="Reflexão sobre o dia..."
                placeholderTextColor={theme.taupeLight}
                multiline
                textAlignVertical="top"
                testID="close-day-comment"
              />
            </View>

            {timeline.length > 0 && (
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
                          isSelected && { borderColor: catColors?.color ?? theme.warmBrown, borderWidth: 2, backgroundColor: catColors?.colorLight ?? theme.cream },
                        ]}
                        onPress={() => toggleMoment(entry.id)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.momentDot, { backgroundColor: catColors?.color ?? theme.warmBrown }]} />
                        <View style={styles.momentInfo}>
                          <Text style={styles.momentTime}>{entry.time}</Text>
                          <Text style={styles.momentTitle}>{entry.title}</Text>
                        </View>
                        {isSelected && (
                          <View style={[styles.momentCheck, { backgroundColor: catColors?.color ?? theme.warmBrown }]}>
                            <Check size={12} color={theme.white} strokeWidth={3} />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[styles.closeBtn, rating === 0 && styles.closeBtnDisabled]}
              onPress={handleSave}
              disabled={rating === 0}
              testID="close-day-save"
            >
              <BookOpen size={20} color={theme.white} />
              <Text style={styles.closeBtnText}>Fechar o Caderno do Dia</Text>
            </TouchableOpacity>

            {nb.isClosed && (
              <View style={styles.alreadyClosedBadge}>
                <Text style={styles.alreadyClosedText}>Este dia já foi fechado ✓</Text>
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
});
