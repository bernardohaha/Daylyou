import React from "react";
import { ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookOpenText, HeartHandshake, Library, UserRound } from "lucide-react-native";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";

export default function ProfileTabScreen() {
  const insets = useSafeAreaInsets();
  const { allDates, notebooks } = useNotebooks();

  const totalEntries = allDates.reduce((accumulator, date) => {
    const notebook = notebooks[date];
    if (!notebook) {
      return accumulator;
    }

    return (
      accumulator +
      notebook.mood.emotions.length +
      notebook.habits.filter((habit) => habit.completed).length +
      notebook.multimedia.length +
      notebook.novidades.length +
      notebook.social.length
    );
  }, 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}> 
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <UserRound size={26} color={theme.deepBrown} />
          </View>
          <Text style={styles.title}>Perfil</Text>
          <Text style={styles.subtitle}>Uma visão rápida da tua biblioteca pessoal de dias vividos.</Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Library size={18} color={theme.warmBrown} />
            <Text style={styles.statNumber}>{allDates.length}</Text>
            <Text style={styles.statLabel}>notebooks</Text>
          </View>
          <View style={styles.statCard}>
            <BookOpenText size={18} color={theme.warmBrown} />
            <Text style={styles.statNumber}>{totalEntries}</Text>
            <Text style={styles.statLabel}>entradas</Text>
          </View>
          <View style={styles.statCard}>
            <HeartHandshake size={18} color={theme.warmBrown} />
            <Text style={styles.statNumber}>{Object.keys(notebooks).length > 0 ? "ativo" : "novo"}</Text>
            <Text style={styles.statLabel}>ritmo</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>A tua app agora tem 3 abas</Text>
          <Text style={styles.infoText}>Perfil para visão geral, Hoje para o notebook atual e Estante para revisitar o calendário mensal e percorrer as capas recentes.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 18,
  },
  heroCard: {
    borderRadius: 28,
    backgroundColor: theme.marbleLight,
    borderWidth: 1,
    borderColor: theme.sand,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  avatarWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: theme.darkBrown,
    textAlign: "center" as const,
  },
  statsGrid: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: theme.white,
    paddingVertical: 20,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  statLabel: {
    fontSize: 11,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.8,
    fontWeight: "700" as const,
  },
  infoCard: {
    borderRadius: 24,
    backgroundColor: theme.cream,
    padding: 20,
    gap: 8,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.darkBrown,
  },
});
