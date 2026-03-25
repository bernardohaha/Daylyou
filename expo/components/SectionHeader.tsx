import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { theme } from "@/constants/colors";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
}

export default React.memo(function SectionHeader({ title, subtitle }: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: theme.taupe,
    marginTop: 2,
  },
});
