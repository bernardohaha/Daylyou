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
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { ArrowLeft, Check, Plus, Flame, Settings, Trash2, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { HABIT_EMOJIS } from "@/constants/notebook";

function HabitItem({
  icon,
  name,
  completed,
  streak,
  onToggle,
}: {
  icon: string;
  name: string;
  completed: boolean;
  streak: number;
  onToggle: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const checkAnim = useRef(new Animated.Value(completed ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(checkAnim, { toValue: completed ? 1 : 0, useNativeDriver: true }).start();
  }, [completed, checkAnim]);

  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.93, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }),
    ]).start();
    onToggle();
  }, [scaleAnim, onToggle]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.habitCard, completed && styles.habitCardCompleted]}
        onPress={handlePress}
        activeOpacity={1}
        testID={`habit-${name}`}
      >
        <Text style={styles.habitIcon}>{icon}</Text>
        <View style={styles.habitInfo}>
          <Text style={[styles.habitName, completed && styles.habitNameCompleted]}>{name}</Text>
          {streak > 0 && (
            <View style={styles.streakRow}>
              <Flame size={12} color={streak >= 7 ? "#D4A04A" : theme.taupe} />
              <Text style={[styles.streakText, streak >= 7 && styles.streakTextHot]}>
                {streak} dia{streak > 1 ? "s" : ""}
              </Text>
            </View>
          )}
        </View>
        <Animated.View
          style={[
            styles.checkCircle,
            completed && styles.checkCircleCompleted,
            { transform: [{ scale: checkAnim }] },
          ]}
        >
          {completed && <Check size={14} color={theme.white} strokeWidth={3} />}
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function HabitsPage() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, toggleHabit, customHabits, addCustomHabit, removeCustomHabit, getHabitStreak } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [showManage, setShowManage] = useState(false);
  const [newHabitName, setNewHabitName] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("🎯");

  const completedCount = nb.habits.filter((h) => h.completed).length;
  const totalCount = nb.habits.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const handleToggle = useCallback(
    (habitId: string) => {
      toggleHabit(date, habitId);
    },
    [date, toggleHabit]
  );

  const handleAddHabit = useCallback(() => {
    if (!newHabitName.trim()) return;
    const id = `custom_${Date.now()}`;
    addCustomHabit({ id, name: newHabitName.trim(), icon: selectedEmoji });
    setNewHabitName("");
    setSelectedEmoji("🎯");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    console.log("[Habits] Added custom habit:", newHabitName.trim());
  }, [newHabitName, selectedEmoji, addCustomHabit]);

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
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            },
          },
        ]
      );
    },
    [removeCustomHabit]
  );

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
          {completedCount === totalCount && totalCount > 0 && (
            <Text style={styles.completeMessage}>Todos os hábitos completados! 🎉</Text>
          )}
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.habitsGrid}>
            {nb.habits.map((habit) => (
              <HabitItem
                key={habit.id}
                icon={habit.icon}
                name={habit.name}
                completed={habit.completed}
                streak={getHabitStreak(habit.id)}
                onToggle={() => handleToggle(habit.id)}
              />
            ))}
          </View>
        </ScrollView>
      </Animated.View>

      <Modal
        visible={showManage}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowManage(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Gerir Hábitos</Text>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowManage(false)}
              testID="close-manage"
            >
              <X size={20} color={theme.deepBrown} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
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
            </View>

            {customHabits.length > 0 && (
              <View style={styles.customSection}>
                <Text style={styles.sectionLabel}>Os teus hábitos</Text>
                {customHabits.map((habit) => (
                  <View key={habit.id} style={styles.customHabitRow}>
                    <Text style={styles.customHabitEmoji}>{habit.icon}</Text>
                    <Text style={styles.customHabitName}>{habit.name}</Text>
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
            )}

            <View style={styles.defaultSection}>
              <Text style={styles.sectionLabel}>Hábitos padrão</Text>
              <Text style={styles.sectionHint}>Estes hábitos estão sempre disponíveis</Text>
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
  habitsGrid: {
    gap: 10,
  },
  habitCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 18,
    gap: 14,
    borderWidth: 1.5,
    borderColor: theme.sand,
  },
  habitCardCompleted: {
    backgroundColor: theme.successLight,
    borderColor: theme.success,
  },
  habitIcon: {
    fontSize: 24,
  },
  habitInfo: {
    flex: 1,
  },
  habitName: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
  },
  habitNameCompleted: {
    color: theme.success,
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  streakText: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.taupe,
  },
  streakTextHot: {
    color: "#D4A04A",
  },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.sandDark,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleCompleted: {
    backgroundColor: theme.success,
    borderColor: theme.success,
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
  modalTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: theme.deepBrown,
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
    gap: 12,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  customHabitEmoji: {
    fontSize: 22,
  },
  customHabitName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.deepBrown,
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
});
