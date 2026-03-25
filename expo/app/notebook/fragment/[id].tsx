import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, MoreVertical, RotateCcw, Sparkles, Trophy } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/constants/colors";
import { FRAGMENT_DURATIONS, FRAGMENT_SENTIMENTS } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { formatDisplayDate, formatShortDate } from "@/utils/date";
import type { FragmentEntry } from "@/types/notebook";

function getSentimentMeta(sentiment: FragmentEntry["sentiment"]) {
  return FRAGMENT_SENTIMENTS.find((item) => item.key === sentiment) ?? FRAGMENT_SENTIMENTS[0];
}

function getDurationLabel(duration: FragmentEntry["duration"]) {
  return FRAGMENT_DURATIONS.find((item) => item.key === duration)?.label ?? duration;
}

function getLinkedLabel(type: string): string {
  switch (type) {
    case "local":
      return "Local";
    case "social":
      return "Pessoas";
    case "activities":
      return "Atividade";
    case "mood":
      return "Mood";
    case "habits":
      return "Hábitos";
    case "media":
      return "Média";
    case "food":
      return "Comida";
    case "sports":
      return "Desporto";
    case "thought":
      return "Pensamento";
    default:
      return type;
  }
}

export default function FragmentDetailScreen() {
  const { id, date } = useLocalSearchParams<{ id: string; date: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getOrCreateNotebook, deleteFragment, toggleFragmentMarco } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fragment = nb.fragments?.find((item) => item.id === id);
  const flipAnim = useRef(new Animated.Value(0)).current;
  const [showMenu, setShowMenu] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    Animated.timing(flipAnim, { toValue: 1, duration: 620, useNativeDriver: true }).start(() => {
      setIsFlipped(true);
    });
  }, [flipAnim]);

  const handleFlip = useCallback(() => {
    const next = isFlipped ? 0 : 1;
    setIsFlipped(!isFlipped);
    void Haptics.selectionAsync();
    Animated.spring(flipAnim, { toValue: next, useNativeDriver: true, tension: 42, friction: 8 }).start();
  }, [flipAnim, isFlipped]);

  const handleDelete = useCallback(() => {
    setShowMenu(false);
    Alert.alert("Apagar fragmento?", "Esta acao nao pode ser desfeita.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Apagar",
        style: "destructive",
        onPress: () => {
          deleteFragment(date, id);
          router.back();
        },
      },
    ]);
  }, [date, deleteFragment, id, router]);

  const handleEdit = useCallback(() => {
    setShowMenu(false);
    router.push({ pathname: "/notebook/fragment/create", params: { date, fragmentId: id } });
  }, [date, id, router]);

  const handleToggleMarco = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleFragmentMarco(date, id);
  }, [date, id, toggleFragmentMarco]);

  const groupedRegistos = useMemo(() => {
    if (!fragment) return [];
    const groups = new Map<string, typeof fragment.linkedRegistos>();
    fragment.linkedRegistos.forEach((item) => {
      const current = groups.get(item.type) ?? [];
      current.push(item);
      groups.set(item.type, current);
    });
    return Array.from(groups.entries()).map(([type, items]) => ({ type, items }));
  }, [fragment]);

  const sentiment = fragment ? getSentimentMeta(fragment.sentiment) : FRAGMENT_SENTIMENTS[0];
  const frontRotate = flipAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const backRotate = flipAnim.interpolate({ inputRange: [0, 1], outputRange: ["180deg", "360deg"] });

  if (!fragment) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.container, styles.emptyContainer, { paddingTop: insets.top + 16 }]}>
          <Text style={styles.emptyEmoji}>✨</Text>
          <Text style={styles.emptyTitle}>Fragmento não encontrado</Text>
          <TouchableOpacity style={styles.headerBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <ArrowLeft size={20} color={theme.deepBrown} />
          </TouchableOpacity>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <ArrowLeft size={20} color={theme.deepBrown} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Sparkles size={16} color={sentiment.color} />
            <Text style={styles.headerTitle}>Fragmento</Text>
          </View>
          <TouchableOpacity style={styles.headerBtn} onPress={() => setShowMenu((value) => !value)} activeOpacity={0.85}>
            <MoreVertical size={18} color={theme.deepBrown} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.flipArea} activeOpacity={1} onPress={handleFlip}>
          <Animated.View style={[styles.flipCard, { transform: [{ perspective: 1200 }, { rotateY: frontRotate }] }]}>
            <View style={styles.face}>
              <View style={[styles.spine, { backgroundColor: sentiment.color }]} />
              {fragment.coverPhoto ? (
                <Image source={{ uri: fragment.coverPhoto }} style={styles.cover} contentFit="cover" />
              ) : (
                <View style={[styles.cover, { backgroundColor: sentiment.colorLight }]}>
                  <Text style={styles.coverEmoji}>{fragment.emoji}</Text>
                </View>
              )}
              <View style={styles.frontBody}>
                <View style={styles.metaRow}>
                  <View style={[styles.pill, { backgroundColor: sentiment.colorLight }]}>
                    <Text style={[styles.pillText, { color: sentiment.color }]}>{sentiment.emoji} {sentiment.label}</Text>
                  </View>
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>{getDurationLabel(fragment.duration)}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.marcoButton, fragment.isMarco && styles.marcoButtonActive]}
                  onPress={handleToggleMarco}
                  activeOpacity={0.85}
                >
                  <Trophy size={15} color={fragment.isMarco ? theme.deepBrown : theme.gold} />
                  <Text style={[styles.marcoButtonText, fragment.isMarco && styles.marcoButtonTextActive]}>
                    {fragment.isMarco ? "Remover Marco" : "Tornar Marco"}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.title}>{fragment.title}</Text>
                <Text style={styles.dateText}>{fragment.duration === "capitulo" ? `${formatShortDate(fragment.date)} - ${fragment.dateEnd ?? ""}` : formatDisplayDate(fragment.date)}</Text>
                {fragment.locationName || fragment.location ? <Text style={styles.subText}>{fragment.locationName ?? fragment.location}</Text> : null}
                {fragment.people.length > 0 ? <Text style={styles.subText}>{fragment.people.join(", ")}</Text> : null}
                {fragment.timeContext ? <Text style={styles.subText}>{fragment.timeContext}</Text> : null}
                <TouchableOpacity style={styles.flipHint} onPress={handleFlip} activeOpacity={0.85}>
                  <RotateCcw size={14} color={theme.warmBrown} />
                  <Text style={styles.flipHintText}>Tocar para virar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>

          <Animated.View style={[styles.flipCard, styles.backCard, { transform: [{ perspective: 1200 }, { rotateY: backRotate }] }]}>
            <ScrollView contentContainerStyle={styles.backContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.backSectionTitle}>Historia</Text>
              <Text style={styles.story}>{fragment.story}</Text>

              {fragment.photos.length > 0 ? (
                <View style={styles.backSection}>
                  <Text style={styles.backSectionTitle}>Galeria</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryRow}>
                    {fragment.photos.map((uri) => <Image key={uri} source={{ uri }} style={styles.galleryImage} contentFit="cover" />)}
                  </ScrollView>
                </View>
              ) : null}

              {groupedRegistos.length > 0 ? (
                <View style={styles.backSection}>
                  <Text style={styles.backSectionTitle}>Registos associados</Text>
                  <View style={styles.groupList}>
                    {groupedRegistos.map((group) => (
                      <View key={group.type} style={styles.groupBlock}>
                        <Text style={styles.groupTitle}>{getLinkedLabel(group.type)}</Text>
                        <View style={styles.pillRow}>
                          {group.items.map((item) => (
                            <View key={`${item.type}-${item.entryId ?? item.label}`} style={styles.linkPill}>
                              <Text style={styles.linkPillText}>
                                {item.emoji ?? "•"}{" "}
                                {item.detailNote ? `${item.label} · ${item.detailNote}` : item.label}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.backSection}>
                <Text style={styles.backSectionTitle}>Tags</Text>
                <View style={styles.pillRow}>
                  {fragment.tags.length > 0 ? fragment.tags.map((tag) => <View key={tag} style={styles.tag}><Text style={styles.tagText}>{tag}</Text></View>) : <Text style={styles.emptyInline}>Sem tags associadas.</Text>}
                </View>
              </View>

              <View style={styles.metaGrid}>
                <View style={styles.metaCard}><Text style={styles.metaLabel}>Data</Text><Text style={styles.metaValue}>{fragment.date}</Text></View>
                <View style={styles.metaCard}><Text style={styles.metaLabel}>Duracao</Text><Text style={styles.metaValue}>{getDurationLabel(fragment.duration)}</Text></View>
                <View style={styles.metaCard}><Text style={styles.metaLabel}>Primeira vez</Text><Text style={styles.metaValue}>{fragment.isFirstTime ? "Sim" : "Nao"}</Text></View>
              </View>
            </ScrollView>
          </Animated.View>
        </TouchableOpacity>

        {showMenu ? (
          <View style={styles.menuOverlay}>
            <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setShowMenu(false)} activeOpacity={1} />
            <View style={[styles.menuCard, { paddingBottom: insets.bottom + 16 }]}>
              <TouchableOpacity style={styles.menuItem} onPress={handleEdit} activeOpacity={0.8}>
                <Text style={styles.menuItemText}>Editar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItemDanger} onPress={handleDelete} activeOpacity={0.8}>
                <Text style={styles.menuItemDangerText}>Apagar</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.marble },
  emptyContainer: { alignItems: "center", justifyContent: "center", gap: 16 },
  emptyEmoji: { fontSize: 46 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, color: theme.deepBrown },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 14 },
  headerBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: theme.cream, borderWidth: 1, borderColor: theme.sand, alignItems: "center", justifyContent: "center" },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerTitle: { fontSize: 16, fontWeight: "700" as const, color: theme.deepBrown },
  flipArea: { flex: 1, paddingHorizontal: 20, paddingBottom: 18 },
  flipCard: { flex: 1, backfaceVisibility: "hidden" as const, borderRadius: 22, overflow: "hidden", backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand, shadowColor: theme.cardShadow, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 1, shadowRadius: 22, elevation: 5 },
  backCard: { position: "absolute", left: 20, right: 20, top: 0, bottom: 18 },
  face: { flex: 1, backgroundColor: theme.white },
  spine: { height: 6 },
  cover: { width: "100%", height: 260, backgroundColor: theme.cream },
  coverEmoji: { fontSize: 64 },
  frontBody: { flex: 1, padding: 18, gap: 10 },
  metaRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: theme.cream },
  pillText: { fontSize: 10, fontWeight: "700" as const, color: theme.deepBrown },
  marcoButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.gold,
  },
  marcoButtonActive: {
    backgroundColor: theme.goldLight,
  },
  marcoButtonText: {
    fontSize: 12,
    fontWeight: "800" as const,
    color: theme.deepBrown,
  },
  marcoButtonTextActive: {
    color: theme.deepBrown,
  },
  title: { fontSize: 24, fontWeight: "800" as const, color: theme.deepBrown, letterSpacing: -0.4 },
  dateText: { fontSize: 12, fontWeight: "700" as const, color: theme.warmBrown, textTransform: "uppercase" as const, letterSpacing: 0.6 },
  subText: { fontSize: 14, color: theme.taupe, lineHeight: 20 },
  flipHint: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginTop: "auto", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: theme.cream },
  flipHintText: { fontSize: 12, fontWeight: "700" as const, color: theme.warmBrown },
  backContent: { padding: 18, paddingBottom: 28, gap: 18 },
  backSection: { gap: 10 },
  backSectionTitle: { fontSize: 15, fontWeight: "700" as const, color: theme.deepBrown },
  story: { fontSize: 15, lineHeight: 23, color: theme.darkBrown },
  galleryRow: { gap: 10, paddingRight: 6 },
  galleryImage: { width: 150, height: 150, borderRadius: 16, backgroundColor: theme.cream },
  groupList: { gap: 10 },
  groupBlock: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: theme.marbleLight, borderWidth: 1, borderColor: theme.sand },
  groupTitle: { fontSize: 13, fontWeight: "700" as const, color: theme.warmBrown },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  linkPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand },
  linkPillText: { fontSize: 12, fontWeight: "600" as const, color: theme.deepBrown },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: theme.deepBrown },
  tagText: { fontSize: 12, fontWeight: "700" as const, color: theme.white },
  emptyInline: { fontSize: 13, color: theme.taupe, fontStyle: "italic" as const },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metaCard: { flexBasis: "31%", flexGrow: 1, padding: 12, borderRadius: 14, backgroundColor: theme.cream, borderWidth: 1, borderColor: theme.sand },
  metaLabel: { fontSize: 11, fontWeight: "700" as const, color: theme.taupe, textTransform: "uppercase" as const, letterSpacing: 0.5 },
  metaValue: { marginTop: 4, fontSize: 13, fontWeight: "700" as const, color: theme.deepBrown },
  menuOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: "flex-end" },
  menuCard: { backgroundColor: theme.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 16, gap: 8, borderTopWidth: 1, borderColor: theme.sand },
  menuItem: { paddingVertical: 14, alignItems: "center", borderRadius: 14, backgroundColor: theme.cream },
  menuItemText: { fontSize: 15, fontWeight: "700" as const, color: theme.deepBrown },
  menuItemDanger: { paddingVertical: 14, alignItems: "center", borderRadius: 14, backgroundColor: theme.errorLight },
  menuItemDangerText: { fontSize: 15, fontWeight: "700" as const, color: theme.error },
});
