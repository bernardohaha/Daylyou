import React, { useCallback } from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { Star } from "lucide-react-native";
import { theme } from "@/constants/colors";

interface RatingStarsProps {
  rating: number;
  onRate?: (rating: number) => void;
  size?: number;
  maxStars?: number;
}

export default React.memo(function RatingStars({ rating, onRate, size = 24, maxStars = 5 }: RatingStarsProps) {
  const handlePress = useCallback(
    (star: number) => {
      if (onRate) onRate(star);
    },
    [onRate]
  );

  return (
    <View style={styles.container}>
      {Array.from({ length: maxStars }, (_, i) => i + 1).map((star) => (
        <TouchableOpacity
          key={star}
          onPress={() => handlePress(star)}
          disabled={!onRate}
          activeOpacity={onRate ? 0.6 : 1}
          testID={`star-${star}`}
        >
          <Star
            size={size}
            color={star <= rating ? theme.gold : theme.sandDark}
            fill={star <= rating ? theme.gold : "transparent"}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 4,
  },
});
