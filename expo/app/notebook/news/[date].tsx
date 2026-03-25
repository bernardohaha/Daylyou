import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Plus, Star } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import QuickRegistrationModal from "@/components/QuickRegistrationModal";
import { theme } from "@/constants/colors";
import { CATEGORY_COLOR_MAP } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { TimelineEntry } from "@/types/notebook";

export default function NewsNotebookPage() {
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
    () => nb.timeline.filter((entry) => entry.category === "news"),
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

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="news-back">
              <ArrowLeft size={22} color={theme.deepBrown} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerEmoji}>📰</Text>
              <Text style={styles.headerTitle}>Notícias</Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={handleOpenNew} testID="news-add">
              <Plus size={20} color={theme.white} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.heroCard}>
              <Text style={styles.heroTitle}>O que te chamou a atenção</Text>
              <Text style={styles.heroText}>
                Guarda notícias, fontes e impacto pessoal para perceber melhor o que realmente te marcou.
              </Text>
            </View>

            {entries.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>📰</Text>
                <Text style={styles.emptyTitle}>Ainda não registaste notícias</Text>
                <Text style={styles.emptyText}>Usa o botão `+` para guardar a notícia que te marcou hoje.</Text>
              </View>
            ) : (
              entries.map((entry) => (
                <TouchableOpacity
                  key={entry.id}
                  style={styles.entryCard}
                  onPress={() => handleOpenEdit(entry)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.entryAccent, { backgroundColor: CATEGORY_COLOR_MAP.news.color }]} />
                  <View style={styles.entryBody}>
                    <View style={styles.entryTopRow}>
                      <View style={styles.entryTopCopy}>
                        <Text style={styles.entryTitle}>{entry.newsData?.title ?? entry.title}</Text>
                        <Text style={styles.entryTime}>{entry.time || "Sem hora"}</Text>
                      </View>
                      {entry.isHighlight ? (
                        <View style={styles.highlightBadge}>
                          <Star size={12} color={theme.gold} fill={theme.gold} />
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.metaWrap}>
                      {entry.newsData?.source ? (
                        <View style={styles.metaChip}>
                          <Text style={styles.metaChipText}>{entry.newsData.source}</Text>
                        </View>
                      ) : null}
                      <View style={styles.metaChip}>
                        <Text style={styles.metaChipText}>{entry.newsData?.category ?? "Sem categoria"}</Text>
                      </View>
                      <View style={styles.metaChip}>
                        <Text style={styles.metaChipText}>{entry.newsData?.impact ?? "Sem impacto"}</Text>
                      </View>
                      <View style={styles.metaChip}>
                        <Text style={styles.metaChipText}>{entry.newsData?.personalRelevance ?? "Sem relevância"}</Text>
                      </View>
                    </View>

                    {entry.subtitle ? <Text style={styles.noteText}>{entry.subtitle}</Text> : null}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </Animated.View>

        <QuickRegistrationModal
          visible={showQuickModal}
          category="news"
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
    backgroundColor: CATEGORY_COLOR_MAP.news.color,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  heroCard: {
    backgroundColor: CATEGORY_COLOR_MAP.news.colorLight,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: `${CATEGORY_COLOR_MAP.news.color}30`,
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
  entryTopCopy: {
    flex: 1,
  },
  entryTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  entryTime: {
    marginTop: 3,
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
    borderRadius: 999,
    backgroundColor: theme.marbleLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.darkBrown,
  },
  noteText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.darkBrown,
  },
});
