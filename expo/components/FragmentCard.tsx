import React, { useCallback, useMemo, useRef } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { FragmentEntry } from "@/types/notebook";
import { FRAGMENT_DURATIONS, FRAGMENT_SENTIMENTS } from "@/constants/notebook";
import { theme } from "@/constants/colors";
import { formatShortDate } from "@/utils/date";

interface FragmentCardProps {
  fragment: FragmentEntry;
  onPress: () => void;
  compact?: boolean;
}

const VARIANT_STYLES = {
  flash: { height: 180, radius: 20, coverHeight: 92 },
  momento: { height: 220, radius: 16, coverHeight: 116 },
  capitulo: { height: 260, radius: 14, coverHeight: 140 },
} as const;

export default React.memo(function FragmentCard({ fragment, onPress, compact = false }: FragmentCardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const sentiment = FRAGMENT_SENTIMENTS.find((item) => item.key === fragment.sentiment) ?? FRAGMENT_SENTIMENTS[0];
  const duration = FRAGMENT_DURATIONS.find((item) => item.key === fragment.duration) ?? FRAGMENT_DURATIONS[1];
  const variant = VARIANT_STYLES[duration.key] ?? VARIANT_STYLES.momento;
  const safeDate = fragment.date ?? "";
  const safeDateEnd = fragment.dateEnd ?? "";
  const dateRange = safeDateEnd && safeDateEnd !== safeDate ? `${formatShortDate(safeDate)} - ${formatShortDate(safeDateEnd)}` : formatShortDate(safeDate);

  const handlePressIn = useCallback(() => {
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [scaleAnim]);

  const peopleLabel = useMemo(() => fragment.people.slice(0, compact ? 1 : 2).join(", "), [compact, fragment.people]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[
          styles.card,
          { minHeight: variant.height, borderRadius: variant.radius },
          fragment.isMarco && styles.cardMarco,
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        testID={`fragment-card-${fragment.id}`}
      >
        <View style={[styles.spine, { backgroundColor: sentiment.color }]} />
        <View style={styles.body}>
          {fragment.isMarco ? (
            <View style={styles.marcoBadge}>
              <Text style={styles.marcoBadgeText}>🏆 Marco</Text>
            </View>
          ) : null}
          <View style={styles.header}>
            <View style={[styles.pill, { backgroundColor: sentiment.colorLight }]}>
              <Text style={[styles.pillText, { color: sentiment.color }]}>{sentiment.emoji} {sentiment.label}</Text>
            </View>
            <View style={[styles.pill, styles.durationPill]}>
              <Text style={styles.pillText}>{duration.emoji} {duration.label}</Text>
            </View>
          </View>
          <View style={[styles.coverWrap, { height: compact ? variant.coverHeight - 14 : variant.coverHeight }]}>
            {fragment.coverPhoto ? (
              <Image source={{ uri: fragment.coverPhoto }} style={styles.cover} contentFit="cover" />
            ) : (
              <LinearGradient colors={[sentiment.color, sentiment.colorLight]} style={styles.cover}>
                <Text style={styles.fallbackEmoji}>{fragment.emoji}</Text>
              </LinearGradient>
            )}
          </View>
          <Text style={styles.title} numberOfLines={compact ? 1 : 2}>{fragment.title}</Text>
          {!compact ? (
            <View style={styles.meta}>
              {fragment.locationName || fragment.location ? <Text style={styles.metaText} numberOfLines={1}>{fragment.locationName ?? fragment.location}</Text> : null}
              {peopleLabel ? <Text style={styles.metaText} numberOfLines={1}>{peopleLabel}</Text> : null}
            </View>
          ) : null}
          <View style={styles.footer}>
            <Text style={styles.dateText} numberOfLines={1}>
              {fragment.duration === "capitulo" ? dateRange : formatShortDate(fragment.date)}
            </Text>
            {fragment.people.length > (compact ? 1 : 2) ? <Text style={styles.extraText}>+{fragment.people.length - (compact ? 1 : 2)}</Text> : null}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.sand,
    overflow: "hidden",
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 4,
  },
  cardMarco: {
    borderColor: theme.gold,
    shadowColor: "rgba(201, 169, 110, 0.18)",
  },
  spine: { width: 6 },
  body: { flex: 1, padding: 14, gap: 10 },
  marcoBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: theme.goldLight,
    borderWidth: 1,
    borderColor: theme.gold,
  },
  marcoBadgeText: {
    fontSize: 10,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  header: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  durationPill: { backgroundColor: theme.cream },
  pillText: { fontSize: 10, fontWeight: "700" as const, color: theme.deepBrown },
  coverWrap: { width: "100%", borderRadius: 14, overflow: "hidden", backgroundColor: theme.cream },
  cover: { flex: 1, alignItems: "center", justifyContent: "center" },
  fallbackEmoji: { fontSize: 34 },
  title: { fontSize: 16, fontWeight: "800" as const, color: theme.deepBrown, letterSpacing: -0.3 },
  meta: { gap: 4 },
  metaText: { fontSize: 12, color: theme.taupe, fontWeight: "600" as const },
  footer: { marginTop: "auto", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dateText: { fontSize: 11, color: theme.warmBrown, fontWeight: "700" as const, textTransform: "uppercase" as const },
  extraText: { fontSize: 11, color: theme.taupe, fontWeight: "700" as const },
});

