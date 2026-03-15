import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { theme } from "@/constants/colors";
import { CATEGORY_COLOR_MAP } from "@/constants/notebook";
import { DatedTimelineEntry, formatEntryRelativeDate, formatEntryTimeLabel, getEntryCategoryEmoji } from "@/utils/entries";

interface EntryPreviewCardProps {
  entry: DatedTimelineEntry;
  onPress?: () => void;
}

export default React.memo(function EntryPreviewCard({ entry, onPress }: EntryPreviewCardProps) {
  const categoryColors = CATEGORY_COLOR_MAP[entry.category];
  const timeLabel = formatEntryTimeLabel(entry.time, entry.endTime);
  const relativeDate = formatEntryRelativeDate(entry.date);
  const emoji = entry.emoji ?? getEntryCategoryEmoji(entry.category);

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: categoryColors?.color ?? theme.warmBrown }]}
      onPress={onPress}
      activeOpacity={0.86}
      disabled={!onPress}
      testID={`entry-preview-${entry.id}`}
    >
      <View style={styles.textureLayer} />
      <View style={styles.emojiWrap}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={1}>
          {entry.title}
        </Text>

        <View style={styles.metaBlock}>
          <Text style={styles.dateLabel}>{relativeDate}</Text>
          {timeLabel ? (
            <Text style={styles.timeLabel} numberOfLines={1}>
              {timeLabel}
            </Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    width: 120,
    minHeight: 140,
    borderRadius: 24,
    padding: 14,
    overflow: "hidden",
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 4,
  },
  textureLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  emojiWrap: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: {
    fontSize: 22,
  },
  content: {
    marginTop: 26,
    gap: 10,
  },
  title: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "800" as const,
    color: theme.white,
    letterSpacing: -0.25,
  },
  metaBlock: {
    gap: 3,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: "rgba(255,255,255,0.92)",
  },
  timeLabel: {
    fontSize: 12,
    color: "rgba(255,255,255,0.78)",
    fontWeight: "600" as const,
  },
});
