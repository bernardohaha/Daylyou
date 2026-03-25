import React, { useCallback, useRef, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  TextInput,
  Modal,
  Alert,
  Switch,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { ArrowLeft, Plus, Settings, Trash2, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { HABIT_DETAIL_TEMPLATE_OPTIONS, HABIT_EMOJIS } from "@/constants/notebook";
import type { CustomHabit, HabitDetailConfig, HabitDetailType } from "@/types/notebook";
import { defaultDetailConfigForType } from "@/utils/habitDetail";
import HabitDayList from "@/components/HabitDayList";
import ActiveListManager from "@/components/ActiveListManager";

function DetailConfigForm({
  draft,
  onChange,
}: {
  draft: HabitDetailConfig;
  onChange: (c: HabitDetailConfig) => void;
}) {
  const setTemplateType = useCallback(
    (t: Exclude<HabitDetailType, "none">) => {
      onChange(defaultDetailConfigForType(t));
    },
    [onChange]
  );

  return (
    <View style={detailFormStyles.wrap}>
      <Text style={detailFormStyles.subLabel}>Tipo de registo</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={detailFormStyles.typeRow}>
        {HABIT_DETAIL_TEMPLATE_OPTIONS.map((opt) => {
          const on = draft.type === opt.type;
          return (
            <TouchableOpacity
              key={opt.type}
              style={[detailFormStyles.typeChip, on && detailFormStyles.typeChipOn]}
              onPress={() => setTemplateType(opt.type)}
              activeOpacity={0.85}
            >
              <Text style={detailFormStyles.typeEmoji}>{opt.emoji}</Text>
              <Text style={[detailFormStyles.typeChipText, on && detailFormStyles.typeChipTextOn]}>{opt.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <Text style={detailFormStyles.typeHint}>
        {HABIT_DETAIL_TEMPLATE_OPTIONS.find((o) => o.type === draft.type)?.description}
      </Text>

      {draft.type === "multi-select" || draft.type === "active-list" ? (
        <ActiveListManager
          title={draft.type === "multi-select" ? "Opções (pills)" : "Livros / focos ativos"}
          hint={
            draft.type === "multi-select"
              ? "Várias pills podem ser escolhidas ao completares o hábito."
              : "O primeiro da lista é sugerido ao completares; remove para arquivar."
          }
          options={draft.options ?? []}
          archived={draft.archived ?? []}
          archiveOnRemove={draft.type === "active-list"}
          onOptionsChange={(options) => onChange({ ...draft, options })}
          onArchivedChange={
            draft.type === "active-list"
              ? (archived) => onChange({ ...draft, archived })
              : undefined
          }
        />
      ) : null}

      {draft.type === "duration" || draft.type === "quantity" ? (
        <View style={detailFormStyles.unitRow}>
          <Text style={detailFormStyles.subLabel}>Unidade</Text>
          <TextInput
            style={detailFormStyles.unitInput}
            value={draft.unit ?? ""}
            onChangeText={(unit) => onChange({ ...draft, unit })}
            placeholder={draft.type === "duration" ? "min" : "L"}
            placeholderTextColor={theme.taupeLight}
          />
        </View>
      ) : null}

      {draft.type === "rating" ? (
        <View style={detailFormStyles.unitRow}>
          <Text style={detailFormStyles.subLabel}>Máximo de estrelas</Text>
          <TextInput
            style={[detailFormStyles.unitInput, detailFormStyles.unitInputNarrow]}
            value={String(draft.max ?? 5)}
            onChangeText={(t) => {
              const n = parseInt(t.replace(/\D/g, ""), 10);
              onChange({ ...draft, max: Number.isFinite(n) && n > 0 ? Math.min(10, n) : 5 });
            }}
            keyboardType="number-pad"
            placeholder="5"
            placeholderTextColor={theme.taupeLight}
          />
        </View>
      ) : null}
    </View>
  );
}

const detailFormStyles = StyleSheet.create({
  wrap: { gap: 12, marginTop: 8 },
  subLabel: { fontSize: 13, fontWeight: "700" as const, color: theme.deepBrown },
  typeRow: { gap: 8, paddingVertical: 4 },
  typeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: theme.cream,
    borderWidth: 1,
    borderColor: theme.sand,
    marginRight: 8,
  },
  typeChipOn: {
    borderColor: theme.warmBrown,
    backgroundColor: theme.goldLight,
  },
  typeEmoji: { fontSize: 16 },
  typeChipText: { fontSize: 12, fontWeight: "700" as const, color: theme.deepBrown, maxWidth: 120 },
  typeChipTextOn: { color: theme.deepBrown },
  typeHint: { fontSize: 11, color: theme.taupe, lineHeight: 16 },
  unitRow: { gap: 8 },
  unitInput: {
    backgroundColor: theme.white,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  unitInputNarrow: { maxWidth: 88 },
});

export default function HabitsPage() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, customHabits, addCustomHabit, removeCustomHabit, editCustomHabit } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [showManage, setShowManage] = useState(false);
  const [newHabitName, setNewHabitName] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("🎯");
  const [wantDetails, setWantDetails] = useState(false);
  const [detailDraft, setDetailDraft] = useState<HabitDetailConfig>(() => defaultDetailConfigForType("text"));

  const [detailEditorHabit, setDetailEditorHabit] = useState<CustomHabit | null>(null);
  const [editorDraft, setEditorDraft] = useState<HabitDetailConfig>(() => defaultDetailConfigForType("text"));

  const completedCount = nb.habits.filter((h) => h.completed).length;
  const totalCount = nb.habits.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const resetAddForm = useCallback(() => {
    setNewHabitName("");
    setSelectedEmoji("🎯");
    setWantDetails(false);
    setDetailDraft(defaultDetailConfigForType("text"));
  }, []);

  const handleAddHabit = useCallback(() => {
    if (!newHabitName.trim()) return;
    let detailConfig: HabitDetailConfig | undefined;
    if (wantDetails && detailDraft.type !== "none") {
      if (detailDraft.type === "multi-select" || detailDraft.type === "active-list") {
        const opts = (detailDraft.options ?? []).map((o) => o.trim()).filter(Boolean);
        if (opts.length === 0) {
          Alert.alert("Opções em falta", "Adiciona pelo menos uma opção à lista.");
          return;
        }
        detailConfig = { ...detailDraft, options: opts };
      } else {
        detailConfig = { ...detailDraft };
      }
    }
    const id = `custom_${Date.now()}`;
    addCustomHabit({
      id,
      name: newHabitName.trim(),
      icon: selectedEmoji,
      detailConfig,
    });
    resetAddForm();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [addCustomHabit, detailDraft, newHabitName, resetAddForm, selectedEmoji, wantDetails]);

  const handleRemoveHabit = useCallback(
    (habitId: string, habitName: string) => {
      Alert.alert(
        "Remover hábito",
        `Tens a certeza que queres remover "${habitName}"?`,
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Remover",
            style: "destructive",
            onPress: () => {
              removeCustomHabit(habitId);
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            },
          },
        ]
      );
    },
    [removeCustomHabit]
  );

  const openDetailEditor = useCallback((habit: CustomHabit) => {
    setDetailEditorHabit(habit);
    setEditorDraft(habit.detailConfig ?? defaultDetailConfigForType("text"));
  }, []);

  const saveDetailEditor = useCallback(() => {
    if (!detailEditorHabit) return;
    if (!editorDraft || editorDraft.type === "none") {
      editCustomHabit(detailEditorHabit.id, { detailConfig: undefined });
      setDetailEditorHabit(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }
    if (editorDraft.type === "multi-select" || editorDraft.type === "active-list") {
      const opts = (editorDraft.options ?? []).map((o) => o.trim()).filter(Boolean);
      if (opts.length === 0) {
        Alert.alert("Opções em falta", "Adiciona pelo menos uma opção.");
        return;
      }
      editCustomHabit(detailEditorHabit.id, {
        detailConfig: { ...editorDraft, options: opts },
      });
    } else {
      editCustomHabit(detailEditorHabit.id, { detailConfig: { ...editorDraft } });
    }
    setDetailEditorHabit(null);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [detailEditorHabit, editCustomHabit, editorDraft]);

  const clearDetailsFromEditor = useCallback(() => {
    setEditorDraft({ type: "none" });
  }, []);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="back">
            <ArrowLeft size={22} color={theme.deepBrown} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerIcon}>⚡</Text>
            <Text style={styles.headerTitle}>Hábitos</Text>
          </View>
          <TouchableOpacity
            style={styles.manageBtn}
            onPress={() => setShowManage(true)}
            testID="manage-habits"
          >
            <Settings size={20} color={theme.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Progresso do dia</Text>
            <Text style={styles.progressCount}>
              {completedCount}/{totalCount}
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <Animated.View
              style={[
                styles.progressBarFill,
                { width: `${Math.round(progress * 100)}%` as unknown as number },
              ]}
            />
          </View>
          {completedCount === totalCount && totalCount > 0 ? (
            <Text style={styles.completeMessage}>Todos os hábitos completados! 🎉</Text>
          ) : null}
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <HabitDayList date={date} hideSectionHeader />
        </ScrollView>
      </Animated.View>

      <Modal
        visible={showManage}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setShowManage(false);
          setDetailEditorHabit(null);
        }}
      >
        <View style={styles.modalContainer}>
          {detailEditorHabit ? (
            <>
              <View style={styles.modalHeader}>
                <TouchableOpacity
                  style={styles.modalBackBtn}
                  onPress={() => setDetailEditorHabit(null)}
                  hitSlop={10}
                >
                  <ArrowLeft size={22} color={theme.deepBrown} />
                </TouchableOpacity>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  Detalhes — {detailEditorHabit.name}
                </Text>
                <View style={styles.modalHeaderSpacer} />
              </View>
              <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
                <DetailConfigForm draft={editorDraft} onChange={setEditorDraft} />
                <TouchableOpacity style={styles.clearDetailsBtn} onPress={clearDetailsFromEditor} activeOpacity={0.8}>
                  <Text style={styles.clearDetailsText}>Remover registo de detalhes</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveDetailsBtn} onPress={saveDetailEditor} activeOpacity={0.88}>
                  <Text style={styles.saveDetailsBtnText}>Guardar modelo</Text>
                </TouchableOpacity>
              </ScrollView>
            </>
          ) : (
            <>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitleManage}>Gerir Hábitos</Text>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setShowManage(false)}
                  testID="close-manage"
                >
                  <X size={20} color={theme.deepBrown} />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.addSection}>
                  <Text style={styles.sectionLabel}>Novo hábito</Text>
                  <View style={styles.emojiPicker}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.emojiRow}>
                        {HABIT_EMOJIS.map((emoji) => (
                          <TouchableOpacity
                            key={emoji}
                            style={[styles.emojiOption, selectedEmoji === emoji && styles.emojiOptionSelected]}
                            onPress={() => setSelectedEmoji(emoji)}
                          >
                            <Text style={styles.emojiText}>{emoji}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                  <View style={styles.addRow}>
                    <TextInput
                      style={styles.addInput}
                      value={newHabitName}
                      onChangeText={setNewHabitName}
                      placeholder="Nome do hábito..."
                      placeholderTextColor={theme.taupeLight}
                      testID="new-habit-name"
                    />
                    <TouchableOpacity
                      style={[styles.addHabitBtn, !newHabitName.trim() && styles.addHabitBtnDisabled]}
                      onPress={handleAddHabit}
                      disabled={!newHabitName.trim()}
                      testID="add-habit"
                    >
                      <Plus size={20} color={theme.white} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={styles.switchLabel}>Registar detalhes ao completar?</Text>
                    <Switch
                      value={wantDetails}
                      onValueChange={(v) => {
                        setWantDetails(v);
                        if (v) setDetailDraft((d) => (d.type === "none" ? defaultDetailConfigForType("text") : d));
                      }}
                      trackColor={{ false: theme.sand, true: theme.goldLight }}
                      thumbColor={wantDetails ? theme.warmBrown : theme.cream}
                    />
                  </View>
                  {wantDetails ? <DetailConfigForm draft={detailDraft} onChange={setDetailDraft} /> : null}
                </View>

                {customHabits.length > 0 ? (
                  <View style={styles.customSection}>
                    <Text style={styles.sectionLabel}>Os teus hábitos</Text>
                    {customHabits.map((habit) => (
                      <View key={habit.id} style={styles.customHabitRow}>
                        <Text style={styles.customHabitEmoji}>{habit.icon}</Text>
                        <View style={styles.customHabitMeta}>
                          <Text style={styles.customHabitName}>{habit.name}</Text>
                          {habit.detailConfig && habit.detailConfig.type !== "none" ? (
                            <Text style={styles.customHabitSub}>Com detalhe: {habit.detailConfig.type}</Text>
                          ) : null}
                        </View>
                        <TouchableOpacity
                          style={styles.editDetailBtn}
                          onPress={() => openDetailEditor(habit)}
                          hitSlop={6}
                        >
                          <Text style={styles.editDetailBtnText}>Editar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.removeHabitBtn}
                          onPress={() => handleRemoveHabit(habit.id, habit.name)}
                          testID={`remove-${habit.id}`}
                        >
                          <Trash2 size={16} color={theme.error} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={styles.defaultSection}>
                  <Text style={styles.sectionLabel}>Hábitos padrão</Text>
                  <Text style={styles.sectionHint}>Sempre disponíveis. O hábito «Exercício» inclui modelo de grupos musculares.</Text>
                  {nb.habits
                    .filter((h) => !h.id.startsWith("custom_"))
                    .map((habit) => (
                      <View key={habit.id} style={styles.defaultHabitRow}>
                        <Text style={styles.customHabitEmoji}>{habit.icon}</Text>
                        <Text style={styles.customHabitName}>{habit.name}</Text>
                      </View>
                    ))}
                </View>
              </ScrollView>
            </>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.marble,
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
  headerIcon: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  manageBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.warmBrown,
    alignItems: "center",
    justifyContent: "center",
  },
  progressSection: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  progressCount: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: theme.warmBrown,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: theme.sand,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: 8,
    backgroundColor: theme.success,
    borderRadius: 4,
  },
  completeMessage: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.success,
    textAlign: "center",
    marginTop: 10,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: theme.marble,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.sand,
  },
  modalBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  modalHeaderSpacer: { width: 40 },
  modalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    textAlign: "center",
  },
  modalTitleManage: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    flex: 1,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  modalContent: {
    padding: 20,
    paddingBottom: 40,
  },
  addSection: {
    marginBottom: 28,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    marginBottom: 12,
  },
  sectionHint: {
    fontSize: 12,
    color: theme.taupe,
    marginTop: -8,
    marginBottom: 12,
  },
  emojiPicker: {
    marginBottom: 12,
  },
  emojiRow: {
    flexDirection: "row",
    gap: 8,
  },
  emojiOption: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: theme.sand,
  },
  emojiOptionSelected: {
    borderColor: theme.warmBrown,
    backgroundColor: theme.goldLight,
  },
  emojiText: {
    fontSize: 20,
  },
  addRow: {
    flexDirection: "row",
    gap: 10,
  },
  addInput: {
    flex: 1,
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  addHabitBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: theme.warmBrown,
    alignItems: "center",
    justifyContent: "center",
  },
  addHabitBtnDisabled: {
    opacity: 0.5,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 8,
    gap: 12,
  },
  switchLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  customSection: {
    marginBottom: 28,
  },
  customHabitRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    gap: 10,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  customHabitEmoji: {
    fontSize: 22,
  },
  customHabitMeta: {
    flex: 1,
    minWidth: 0,
  },
  customHabitName: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  customHabitSub: {
    fontSize: 11,
    color: theme.taupe,
    marginTop: 2,
  },
  editDetailBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: theme.cream,
  },
  editDetailBtnText: {
    fontSize: 12,
    fontWeight: "700" as const,
    color: theme.warmBrown,
  },
  removeHabitBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.errorLight,
    alignItems: "center",
    justifyContent: "center",
  },
  defaultSection: {
    marginBottom: 20,
  },
  defaultHabitRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.cream,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    gap: 12,
  },
  clearDetailsBtn: {
    marginTop: 20,
    alignSelf: "flex-start",
    paddingVertical: 8,
  },
  clearDetailsText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.taupe,
    textDecorationLine: "underline",
  },
  saveDetailsBtn: {
    marginTop: 16,
    backgroundColor: theme.warmBrown,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  saveDetailsBtnText: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.white,
  },
});
