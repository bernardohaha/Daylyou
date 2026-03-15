import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Plus, Star, Trophy } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import QuickRegistrationModal from "@/components/QuickRegistrationModal";
import { theme } from "@/constants/colors";
import { CATEGORY_COLOR_MAP, SPORTS_TYPES } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { TimelineEntry } from "@/types/notebook";

export default function SportsNotebookPage() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [showQuickModal, setShowQuickModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const entries = useMemo(
    () => nb.timeline.filter((entry) => entry.category === "sports"),
    [nb.timeline]
  );

  const handleOpenNew = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingEntry(null);
    setShowQuickModal(true);
  }, []);

  const handleOpenEdit = useCallback((entry: TimelineEntry) => {
    void Haptics.selectionAsync();
    setEditingEntry(entry);
    setShowQuickModal(true);
  }, []);

  const highlightsCount = entries.filter((entry) => entry.isHighlight).length;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="sports-back">
              <ArrowLeft size={22} color={theme.deepBrown} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerEmoji}>⚽</Text>
              <Text style={styles.headerTitle}>Desporto</Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={handleOpenNew} testID="sports-add">
              <Plus size={20} color={theme.white} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.heroCard}>
              <Text style={styles.heroTitle}>O que acompanhou o teu dia</Text>
              <Text style={styles.heroText}>
                Regista jogos, provas e momentos desportivos com resultado, equipa apoiada e emoção.
              </Text>
              <View style={styles.heroStats}>
                <View style={styles.statPill}>
                  <Text style={styles.statValue}>{entries.length}</Text>
                  <Text style={styles.statLabel}>registos</Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statValue}>{highlightsCount}</Text>
                  <Text style={styles.statLabel}>destaques</Text>
                </View>
              </View>
            </View>

            {entries.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>⚽</Text>
                <Text style={styles.emptyTitle}>Ainda não registaste desporto</Text>
                <Text style={styles.emptyText}>Usa o botão `+` para guardar um jogo, corrida ou prova.</Text>
              </View>
            ) : (
              entries.map((entry) => {
                const sportInfo = SPORTS_TYPES.find((item) => item.key === entry.sportsData?.sportType);
                return (
                  <TouchableOpacity
                    key={entry.id}
                    style={styles.entryCard}
                    onPress={() => handleOpenEdit(entry)}
                    activeOpacity={0.85}
                  >
                    <View
                      style={[
                        styles.entryAccent,
                        { backgroundColor: CATEGORY_COLOR_MAP.sports.color },
                      ]}
                    />
                    <View style={styles.entryBody}>
                      <View style={styles.entryTopRow}>
                        <View style={styles.entryTitleWrap}>
                          <Text style={styles.entryEmoji}>{sportInfo?.emoji ?? entry.emoji ?? "⚽"}</Text>
                          <View style={styles.entryCopy}>
                            <Text style={styles.entryTitle}>{entry.title}</Text>
                            <Text style={styles.entryTime}>{entry.time || "Sem hora"}</Text>
                          </View>
                        </View>
                        {entry.isHighlight ? (
                          <View style={styles.highlightBadge}>
                            <Star size={12} color={theme.gold} fill={theme.gold} />
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.metaWrap}>
                        {entry.sportsData?.competition ? (
                          <View style={styles.metaChip}>
                            <Text style={styles.metaChipText}>{entry.sportsData.competition}</Text>
                          </View>
                        ) : null}
                        {entry.sportsData?.result ? (
                          <View style={[styles.metaChip, styles.resultChip]}>
                            <Trophy size={12} color={theme.deepBrown} />
                            <Text style={styles.metaChipText}>{entry.sportsData.result}</Text>
                          </View>
                        ) : null}
                        {entry.sportsData?.supportedTeam ? (
                          <View style={styles.metaChip}>
                            <Text style={styles.metaChipText}>Apoiei {entry.sportsData.supportedTeam}</Text>
                          </View>
                        ) : null}
                        {entry.sportsData?.emotion ? (
                          <View style={styles.metaChip}>
                            <Text style={styles.metaChipText}>{entry.sportsData.emotion}</Text>
                          </View>
                        ) : null}
                      </View>

                      {entry.sportsData?.teams ? (
                        <Text style={styles.supportingText}>{entry.sportsData.teams}</Text>
                      ) : null}
                      {entry.subtitle ? <Text style={styles.noteText}>{entry.subtitle}</Text> : null}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </Animated.View>

        <QuickRegistrationModal
          visible={showQuickModal}
          category="sports"
          date={date}
          existingEntry={editingEntry}
          onClose={() => {
            setShowQuickModal(false);
            setEditingEntry(null);
          }}
          onSaved={() => {
            setShowQuickModal(false);
            setEditingEntry(null);
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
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
  headerEmoji: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CATEGORY_COLOR_MAP.sports.color,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  heroCard: {
    backgroundColor: CATEGORY_COLOR_MAP.sports.colorLight,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: `${CATEGORY_COLOR_MAP.sports.color}30`,
    padding: 20,
    gap: 10,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  heroText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.darkBrown,
  },
  heroStats: {
    flexDirection: "row",
    gap: 10,
  },
  statPill: {
    backgroundColor: theme.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: theme.sand,
    minWidth: 90,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: theme.white,
    borderRadius: 22,
    padding: 28,
    gap: 8,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  emptyEmoji: {
    fontSize: 34,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.taupe,
    textAlign: "center" as const,
  },
  entryCard: {
    flexDirection: "row",
    backgroundColor: theme.white,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.sand,
  },
  entryAccent: {
    width: 6,
  },
  entryBody: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  entryTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  entryTitleWrap: {
    flex: 1,
    flexDirection: "row",
    gap: 10,
  },
  entryEmoji: {
    fontSize: 20,
  },
  entryCopy: {
    flex: 1,
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  entryTime: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  highlightBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.cream,
  },
  metaWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: theme.marbleLight,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  resultChip: {
    backgroundColor: "#F5EFD8",
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.darkBrown,
  },
  supportingText: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  noteText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.darkBrown,
  },
});
