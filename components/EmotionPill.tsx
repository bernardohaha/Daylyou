import React, { useCallback } from "react";
import { TouchableOpacity, Text, StyleSheet, View } from "react-native";
import { theme } from "@/constants/colors";
import { INTENSITY_LEVELS } from "@/constants/notebook";
import { IntensityLevel } from "@/types/notebook";
import * as Haptics from "expo-haptics";

interface EmotionPillProps {
  label: string;
  emoji: string;
  selected: boolean;
  intensity?: IntensityLevel;
  onToggle: (label: string) => void;
  onIntensity?: (label: string, level: IntensityLevel) => void;
}

export default React.memo(function EmotionPill({ label, emoji, selected, intensity, onToggle, onIntensity }: EmotionPillProps) {
  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle(label);
  }, [label, onToggle]);

  const handleIntensity = useCallback((level: IntensityLevel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onIntensity?.(label, level);
  }, [label, onIntensity]);

  return (
    <View>
      <TouchableOpacity
        style={[styles.pill, selected && styles.pillSelected]}
        onPress={handlePress}
        activeOpacity={0.7}
        testID={`emotion-${label}`}
      >
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
      </TouchableOpacity>
      {selected && onIntensity && (
        <View style={styles.intensityRow}>
          {INTENSITY_LEVELS.map((level) => (
            <TouchableOpacity
              key={level.key}
              style={[
                styles.intensityDot,
                { backgroundColor: intensity === level.key ? level.color : theme.sand },
              ]}
              onPress={() => handleIntensity(level.key)}
              testID={`intensity-${label}-${level.key}`}
            >
              <Text style={[
                styles.intensityLabel,
                intensity === level.key && styles.intensityLabelActive,
              ]}>
                {level.label[0]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
    gap: 6,
  },
  pillSelected: {
    backgroundColor: theme.warmBrown,
    borderColor: theme.warmBrown,
  },
  emoji: {
    fontSize: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "500" as const,
    color: theme.darkBrown,
  },
  labelSelected: {
    color: theme.white,
  },
  intensityRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
    marginBottom: 2,
  },
  intensityDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  intensityLabel: {
    fontSize: 10,
    fontWeight: "700" as const,
    color: theme.white,
  },
  intensityLabelActive: {
    color: theme.white,
  },
});
