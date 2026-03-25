import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { ArrowLeft, Check, ImagePlus, Trophy, X } from "lucide-react-native";
import { Image } from "expo-image";
import { theme } from "@/constants/colors";
import { MONTHLY_STAT_CARDS } from "@/constants/notebook";
import { useNotebooks } from "@/providers/NotebookProvider";
import { formatMonthLabel } from "@/utils/date";

function formatPercent(value: number | null): string {
  if (value === null) return "--";
  return `${value}%`;
}

export default function MonthlyNotebookScreen() {
  const { month } = useLocalSearchParams<{ month: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getMonthlyStats, getOrCreateMonthlyNotebook, updateMonthlyNotebook } = useNotebooks();
  const monthlyNotebook = getOrCreateMonthlyNotebook(month);
  const stats = useMemo(() => getMonthlyStats(month), [getMonthlyStats, month]);
  const [coverPhrase, setCoverPhrase] = useState(monthlyNotebook.coverPhrase ?? stats.generatedPhrase);
  const [closingNote, setClosingNote] = useState(monthlyNotebook.closingNote ?? "");

  const coverPhotos = monthlyNotebook.coverPhotos.length > 0
    ? monthlyNotebook.coverPhotos
    : stats.generatedCoverPhotos;
  const title = formatMonthLabel(month);

  useEffect(() => {
    setCoverPhrase(monthlyNotebook.coverPhrase ?? stats.generatedPhrase);
    setClosingNote(monthlyNotebook.closingNote ?? "");
  }, [monthlyNotebook.closingNote, monthlyNotebook.coverPhrase, stats.generatedPhrase]);

  const handleBack = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, [router]);

  const handleSaveCover = useCallback(() => {
    updateMonthlyNotebook(month, { coverPhrase });
  }, [coverPhrase, month, updateMonthlyNotebook]);

  const handleCloseMonth = useCallback(() => {
    updateMonthlyNotebook(month, {
      coverPhrase,
      closingNote,
      isClosed: true,
      closedAt: new Date().toISOString(),
    });
  }, [closingNote, coverPhrase, month, updateMonthlyNotebook]);

  const handlePickCoverPhoto = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: true,
    });
    if (result.canceled || !result.assets[0]?.uri) return;
    const nextPhotos = [...coverPhotos, result.assets[0].uri].filter((photo, index, arr) => arr.indexOf(photo) === index).slice(0, 4);
    updateMonthlyNotebook(month, { coverPhotos: nextPhotos });
  }, [coverPhotos, month, updateMonthlyNotebook]);

  const handleRemoveCoverPhoto = useCallback((photo: string) => {
    updateMonthlyNotebook(month, { coverPhotos: coverPhotos.filter((item) => item !== photo) });
  }, [coverPhotos, month, updateMonthlyNotebook]);

  const statCards = useMemo(() => [
    { key: "habitCompletionRate", value: `${stats.habitCompletionRate}%` },
    { key: "objectiveCompletionRate", value: formatPercent(stats.objectiveCompletionRate) },
    { key: "totalFragments", value: String(stats.totalFragments) },
    { key: "totalMarcos", value: String(stats.totalMarcos) },
    { key: "uniqueLocationsCount", value: String(stats.uniqueLocationsCount) },
    { key: "daysWithEntries", value: String(stats.daysWithEntries) },
  ], [stats]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.85}>
            <ArrowLeft size={20} color={theme.deepBrown} />
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>{title}</Text>
            <Text style={styles.headerSubtitle}>{stats.totalEntries} entradas e {stats.totalMarcos} marcos</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.coverCard}>
            <View style={styles.coverTopRow}>
              <Text style={styles.coverEmoji}>{stats.dominantEmoji}</Text>
              {monthlyNotebook.isClosed ? (
                <View style={styles.closedBadge}>
                  <Check size={14} color={theme.success} />
                  <Text style={styles.closedBadgeText}>Fechado</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.coverGrid}>
              {coverPhotos.slice(0, 4).map((photo) => (
                <TouchableOpacity key={photo} style={styles.coverPhotoWrap} onPress={() => handleRemoveCoverPhoto(photo)} activeOpacity={0.86}>
                  <Image source={{ uri: photo }} style={styles.coverPhoto} contentFit="cover" />
                  <View style={styles.coverPhotoRemove}><X size={12} color={theme.white} /></View>
                </TouchableOpacity>
              ))}
              {coverPhotos.length === 0 ? <View style={styles.coverPlaceholder}><Text style={styles.coverPlaceholderText}>Sem fotos para a capa</Text></View> : null}
            </View>
            <TouchableOpacity style={styles.coverPhotoButton} onPress={() => void handlePickCoverPhoto()} activeOpacity={0.85}>
              <ImagePlus size={16} color={theme.white} />
              <Text style={styles.coverPhotoButtonText}>Editar fotos da capa</Text>
            </TouchableOpacity>
            <TextInput style={styles.coverInput} value={coverPhrase} onChangeText={setCoverPhrase} onBlur={handleSaveCover} placeholder="Frase da capa" placeholderTextColor={theme.taupeLight} />
          </View>

          <View style={styles.statsGrid}>
            {MONTHLY_STAT_CARDS.map((card, index) => (
              <View key={card.key} style={styles.statCard}>
                <Text style={styles.statEmoji}>{card.emoji}</Text>
                <Text style={styles.statValue}>{statCards[index]?.value ?? "--"}</Text>
                <Text style={styles.statLabel}>{card.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resumo do mes</Text>
            <Text style={styles.sectionText}>🎬 {stats.mediaCounts.movie} filmes, 📺 {stats.mediaCounts.series} series, ⚽ {stats.sportsCount} registos de desporto, 📰 {stats.newsCount} noticias, 📖 {stats.totalFragments} fragmentos.</Text>
            <Text style={styles.sectionText}>👥 {stats.topPeople.length > 0 ? stats.topPeople.map((person) => `${person.name} × ${person.count}`).join("  ") : "Sem pessoas recorrentes neste mes."}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reflexao final</Text>
            <TextInput style={styles.noteInput} value={closingNote} onChangeText={setClosingNote} multiline placeholder="Que leitura fazes deste mes?" placeholderTextColor={theme.taupeLight} />
            <TouchableOpacity style={styles.closeButton} onPress={handleCloseMonth} activeOpacity={0.85}>
              <Check size={18} color={theme.white} />
              <Text style={styles.closeButtonText}>Fechar mes</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Marcos do mes</Text>
            <View style={styles.marcoList}>
              {stats.marcos.map((item) => (
                <TouchableOpacity
                  key={`${item.source}-${item.id}`}
                  style={styles.marcoCard}
                  onPress={() => item.source === "fragment"
                    ? router.push({ pathname: "/notebook/fragment/[id]" as any, params: { id: item.id, date: item.date } })
                    : router.push({ pathname: "/notebook/[date]" as any, params: { date: item.date, entryId: item.id } })}
                  activeOpacity={0.82}
                >
                  <Text style={styles.marcoEmoji}>{item.emoji || "🏆"}</Text>
                  <View style={styles.marcoCopy}>
                    <Text style={styles.marcoTitle}>{item.title}</Text>
                    <Text style={styles.marcoMeta}>{item.date} · {item.categoryLabel}</Text>
                  </View>
                  <Trophy size={16} color={theme.gold} />
                </TouchableOpacity>
              ))}
              {stats.marcos.length === 0 ? <Text style={styles.emptyText}>Ainda nao ha marcos neste mes.</Text> : null}
            </View>
          </View>
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.marble },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 },
  backButton: { width: 42, height: 42, borderRadius: 16, backgroundColor: theme.cream, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.sand },
  headerCopy: { flex: 1, gap: 2 },
  headerTitle: { fontSize: 26, fontWeight: "800" as const, color: theme.deepBrown },
  headerSubtitle: { fontSize: 13, color: theme.taupe, fontWeight: "600" as const },
  content: { paddingHorizontal: 20, gap: 16 },
  coverCard: { borderRadius: 24, padding: 18, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand, gap: 14 },
  coverTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  coverEmoji: { fontSize: 32 },
  closedBadge: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: theme.successLight },
  closedBadgeText: { fontSize: 12, fontWeight: "700" as const, color: theme.success },
  coverGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  coverPhotoWrap: { width: "48%" as const, aspectRatio: 1 },
  coverPhoto: { width: "100%" as const, height: "100%" as const, borderRadius: 16, backgroundColor: theme.cream },
  coverPhotoRemove: { position: "absolute", top: 8, right: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: theme.overlay, alignItems: "center", justifyContent: "center" },
  coverPlaceholder: { width: "100%" as const, borderRadius: 16, paddingVertical: 32, backgroundColor: theme.cream, alignItems: "center" },
  coverPlaceholderText: { fontSize: 13, color: theme.taupe },
  coverPhotoButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, paddingVertical: 12, backgroundColor: theme.deepBrown },
  coverPhotoButtonText: { fontSize: 13, fontWeight: "700" as const, color: theme.white },
  coverInput: { borderRadius: 16, borderWidth: 1, borderColor: theme.sand, backgroundColor: theme.marbleLight, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15, color: theme.deepBrown },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 12 },
  statCard: { width: "47%" as const, borderRadius: 18, padding: 16, backgroundColor: theme.marbleLight, borderWidth: 1, borderColor: theme.sand, gap: 6 },
  statEmoji: { fontSize: 20 },
  statValue: { fontSize: 22, fontWeight: "800" as const, color: theme.deepBrown },
  statLabel: { fontSize: 12, fontWeight: "700" as const, color: theme.taupe, textTransform: "uppercase" as const },
  section: { borderRadius: 22, padding: 18, backgroundColor: theme.white, borderWidth: 1, borderColor: theme.sand, gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "800" as const, color: theme.deepBrown },
  sectionText: { fontSize: 14, lineHeight: 21, color: theme.darkBrown },
  noteInput: { minHeight: 120, borderRadius: 16, borderWidth: 1, borderColor: theme.sand, backgroundColor: theme.marbleLight, padding: 14, fontSize: 15, color: theme.deepBrown, textAlignVertical: "top" as const },
  closeButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, paddingVertical: 14, backgroundColor: theme.deepBrown },
  closeButtonText: { fontSize: 15, fontWeight: "800" as const, color: theme.white },
  marcoList: { gap: 10 },
  marcoCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 14, backgroundColor: "#FFF8E7", borderWidth: 1, borderColor: theme.gold },
  marcoEmoji: { fontSize: 24 },
  marcoCopy: { flex: 1, gap: 3 },
  marcoTitle: { fontSize: 14, fontWeight: "800" as const, color: theme.deepBrown },
  marcoMeta: { fontSize: 12, color: theme.darkBrown },
  emptyText: { fontSize: 13, color: theme.taupe, fontStyle: "italic" as const },
});
