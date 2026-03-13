import React, { useCallback, useMemo, useRef } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Star, Heart, Sparkles, Zap, BookOpen } from "lucide-react-native";
import { theme } from "@/constants/colors";
import { DailyNotebook } from "@/types/notebook";
import { formatDisplayDate, formatShortDate, isToday } from "@/utils/date";

interface NotebookShelfCardProps {
  date: string;
  notebook: DailyNotebook;
  onPress: () => void;
  compact?: boolean;
}

export default React.memo(function NotebookShelfCard({
  date,
  notebook,
  onPress,
  compact = false,
}: NotebookShelfCardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const today = isToday(date);

  const completedHabits = notebook.habits.filter((habit) => habit.completed).length;
  const moodCount = notebook.mood.emotions.length;
  const mediaCount = notebook.multimedia.length;
  const socialCount = notebook.social.length;
  const novidadesCount = notebook.novidades.length;
  const totalEntries = moodCount + completedHabits + mediaCount + socialCount + novidadesCount;

  const tagItems = useMemo(() => {
    const items: string[] = [];
    if (moodCount > 0) items.push(notebook.mood.emotions.slice(0, 2).join(", "));
    if (completedHabits > 0) items.push(`${completedHabits} hábitos`);
    if (mediaCount > 0) items.push(`${mediaCount} média`);
    if (socialCount > 0) items.push(`${socialCount} social`);
    if (novidadesCount > 0) items.push(`${novidadesCount} novidades`);
    return items.slice(0, compact ? 2 : 4);
  }, [compact, completedHabits, mediaCount, moodCount, notebook.mood.emotions, novidadesCount, socialCount]);

  const previewImage = notebook.photos[0] ?? notebook.social[0]?.photos?.[0] ?? notebook.multimedia[0]?.posterUrl;
  const ratingColors = ["", theme.rating1, theme.rating2, theme.rating3, theme.rating4, theme.rating5];

  const handlePressIn = useCallback(() => {
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [scaleAnim]);

  return (
    <Animated.View style={[compact ? styles.compactWrap : styles.wrap, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={[styles.card, compact && styles.compactCard]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        testID={`shelf-card-${date}`}
      >
        <View style={styles.textureLayer} />
        <View style={styles.spine} />
        <View style={styles.inner}>
          <View style={styles.topRow}>
            <View>
              <Text style={styles.dateShort}>{formatShortDate(date)}</Text>
              <Text style={styles.dateFull} numberOfLines={1}>{formatDisplayDate(date)}</Text>
            </View>
            <View style={styles.pillsRow}>
              {today ? (
                <View style={styles.todayPill}>
                  <Text style={styles.todayPillText}>Hoje</Text>
                </View>
              ) : null}
              {notebook.dayRating > 0 ? (
                <View style={styles.ratingPill}>
                  <Star
                    size={11}
                    color={ratingColors[notebook.dayRating]}
                    fill={ratingColors[notebook.dayRating]}
                  />
                  <Text style={[styles.ratingText, { color: ratingColors[notebook.dayRating] }]}>
                    {notebook.dayRating}/5
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          {previewImage ? (
            <Image source={{ uri: previewImage }} style={[styles.previewImage, compact && styles.compactImage]} contentFit="cover" />
          ) : (
            <View style={[styles.previewFallback, compact && styles.compactImage]}>
              <BookOpen size={compact ? 18 : 22} color={theme.taupe} />
              <Text style={styles.previewFallbackText}>Capa do dia</Text>
            </View>
          )}

          {notebook.summary ? (
            <Text style={styles.summary} numberOfLines={compact ? 2 : 3}>
              {notebook.summary}
            </Text>
          ) : (
            <Text style={styles.summaryPlaceholder} numberOfLines={2}>
              Um dia ainda por escrever.
            </Text>
          )}

          {tagItems.length > 0 ? (
            <View style={styles.tagsRow}>
              {tagItems.map((tag) => (
                <View key={`${date}-${tag}`} style={styles.tag}>
                  <Text style={styles.tagText} numberOfLines={1}>{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.footer}>
            <View style={styles.footerIcons}>
              {moodCount > 0 ? <Heart size={12} color={theme.warmBrown} /> : null}
              {completedHabits > 0 ? <Zap size={12} color={theme.gold} /> : null}
              {mediaCount > 0 || novidadesCount > 0 ? <Sparkles size={12} color={theme.accent} /> : null}
            </View>
            <Text style={styles.entryCount}>{totalEntries} entradas</Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    width: 292,
  },
  compactWrap: {
    width: 248,
  },
  card: {
    minHeight: 306,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: theme.marbleLight,
    borderWidth: 1,
    borderColor: theme.sand,
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 4,
    flexDirection: "row",
  },
  compactCard: {
    minHeight: 270,
  },
  textureLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  spine: {
    width: 6,
    backgroundColor: theme.sandDark,
  },
  inner: {
    flex: 1,
    padding: 18,
    gap: 12,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  dateShort: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.warmBrown,
    textTransform: "uppercase" as const,
    letterSpacing: 0.8,
  },
  dateFull: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: -0.3,
  },
  pillsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  todayPill: {
    backgroundColor: theme.deepBrown,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  todayPillText: {
    fontSize: 10,
    fontWeight: "700" as const,
    color: theme.white,
    textTransform: "uppercase" as const,
    letterSpacing: 0.7,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: theme.cream,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: "700" as const,
  },
  previewImage: {
    width: "100%",
    height: 126,
    borderRadius: 18,
    backgroundColor: theme.cream,
  },
  compactImage: {
    height: 108,
  },
  previewFallback: {
    width: "100%",
    height: 126,
    borderRadius: 18,
    backgroundColor: theme.cream,
    borderWidth: 1,
    borderColor: theme.sand,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  previewFallbackText: {
    fontSize: 12,
    color: theme.taupe,
    fontWeight: "600" as const,
  },
  summary: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.darkBrown,
    fontStyle: "italic" as const,
    minHeight: 42,
  },
  summaryPlaceholder: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.taupeLight,
    fontStyle: "italic" as const,
    minHeight: 40,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tag: {
    maxWidth: "100%",
    borderRadius: 999,
    backgroundColor: theme.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  tagText: {
    fontSize: 11,
    color: theme.warmBrown,
    fontWeight: "500" as const,
  },
  footer: {
    marginTop: "auto",
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.sandDark,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  entryCount: {
    fontSize: 11,
    color: theme.taupe,
    fontWeight: "600" as const,
  },
});
