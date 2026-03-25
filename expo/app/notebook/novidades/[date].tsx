import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { ArrowLeft, Plus, X, Sparkles } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { NOVIDADE_CATEGORIES } from "@/constants/notebook";
import { NovidadeEntry } from "@/types/notebook";

function getCategoryInfo(categoryKey: string | undefined) {
  if (!categoryKey) return null;
  return NOVIDADE_CATEGORIES.find((c) => c.key === categoryKey || c.label === categoryKey) ?? null;
}

export default function NovidadesPage() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, addNovidade } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const resetForm = useCallback(() => {
    setTitle("");
    setDescription("");
    setCategory("");
    setIsAdding(false);
  }, []);

  const handleSave = useCallback(() => {
    if (!title.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const entry: NovidadeEntry = {
      id: Date.now().toString(),
      title: title.trim(),
      description: description.trim(),
      category: category || undefined,
    };
    addNovidade(date, entry);
    resetForm();
  }, [date, title, description, category, addNovidade, resetForm]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} testID="back">
              <ArrowLeft size={22} color={theme.deepBrown} />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerIcon}>✨</Text>
              <Text style={styles.headerTitle}>Novidades</Text>
            </View>
            <TouchableOpacity
              style={[styles.addBtn, isAdding && styles.addBtnActive]}
              onPress={() => (isAdding ? resetForm() : setIsAdding(true))}
              testID="add-novidade"
            >
              {isAdding ? (
                <X size={20} color={theme.deepBrown} />
              ) : (
                <Plus size={20} color={theme.white} />
              )}
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {isAdding && (
              <View style={styles.form}>
                <Text style={styles.formTitle}>Algo novo hoje?</Text>
                <Text style={styles.formSubtitle}>Regista algo que experimentaste pela primeira vez</Text>

                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="O que foi?"
                  placeholderTextColor={theme.taupeLight}
                  testID="novidade-title"
                />

                <TextInput
                  style={[styles.input, styles.descInput]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Descreve a experiência..."
                  placeholderTextColor={theme.taupeLight}
                  multiline
                  textAlignVertical="top"
                />

                <Text style={styles.catLabel}>Categoria</Text>
                <View style={styles.catGrid}>
                  {NOVIDADE_CATEGORIES.map((cat) => {
                    const isSelected = category === cat.key;
                    return (
                      <TouchableOpacity
                        key={cat.key}
                        style={[
                          styles.catChip,
                          isSelected && { backgroundColor: cat.color, borderColor: cat.color },
                        ]}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setCategory(category === cat.key ? "" : cat.key);
                        }}
                      >
                        <Text style={styles.catIcon}>{cat.icon}</Text>
                        <Text style={[styles.catText, isSelected && styles.catTextActive]}>
                          {cat.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={[styles.saveButton, !title.trim() && styles.saveButtonDisabled]}
                  onPress={handleSave}
                  disabled={!title.trim()}
                  testID="save-novidade"
                >
                  <Sparkles size={18} color={theme.white} />
                  <Text style={styles.saveButtonText}>Guardar Novidade</Text>
                </TouchableOpacity>
              </View>
            )}

            {nb.novidades.length > 0 && (
              <View style={styles.entriesSection}>
                {nb.novidades.map((entry, index) => {
                  const catInfo = getCategoryInfo(entry.category);
                  return (
                    <View key={entry.id} style={styles.entryCard}>
                      <View style={[
                        styles.entryAccent,
                        { backgroundColor: catInfo?.color ?? theme.gold },
                      ]} />
                      <View style={styles.entryBody}>
                        <View style={styles.entryTopRow}>
                          {catInfo ? (
                            <View style={[styles.entryCatBadge, { backgroundColor: `${catInfo.color}20` }]}>
                              <Text style={styles.entryCatIcon}>{catInfo.icon}</Text>
                              <Text style={[styles.entryCatText, { color: catInfo.color }]}>{catInfo.label}</Text>
                            </View>
                          ) : entry.category ? (
                            <View style={styles.entryCatBadgePlain}>
                              <Text style={styles.entryCatTextPlain}>{entry.category}</Text>
                            </View>
                          ) : null}
                          <View style={styles.entryNumberBadge}>
                            <Text style={styles.entryNumberText}>#{index + 1}</Text>
                          </View>
                        </View>
                        <Text style={styles.entryTitle}>{entry.title}</Text>
                        {entry.description ? (
                          <Text style={styles.entryDesc}>{entry.description}</Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {nb.novidades.length === 0 && !isAdding && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>✨</Text>
                <Text style={styles.emptyText}>Nenhuma novidade registada</Text>
                <Text style={styles.emptySubtext}>Experimentaste algo novo hoje?</Text>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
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
  headerIcon: {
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
    backgroundColor: theme.warmBrown,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnActive: {
    backgroundColor: theme.cream,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  form: {
    backgroundColor: theme.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 13,
    color: theme.taupe,
    marginBottom: 20,
  },
  input: {
    backgroundColor: theme.marbleLight,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
    marginBottom: 10,
  },
  descInput: {
    minHeight: 80,
  },
  catLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
    marginBottom: 10,
    marginTop: 4,
  },
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: theme.cream,
    borderWidth: 1.5,
    borderColor: theme.sand,
    gap: 6,
  },
  catIcon: {
    fontSize: 16,
  },
  catText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  catTextActive: {
    color: theme.white,
  },
  saveButton: {
    backgroundColor: theme.warmBrown,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.white,
  },
  entriesSection: {
    gap: 12,
  },
  entryCard: {
    flexDirection: "row",
    backgroundColor: theme.white,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.sand,
  },
  entryAccent: {
    width: 5,
  },
  entryBody: {
    flex: 1,
    padding: 16,
  },
  entryTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  entryCatBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  entryCatIcon: {
    fontSize: 13,
  },
  entryCatText: {
    fontSize: 11,
    fontWeight: "700" as const,
  },
  entryCatBadgePlain: {
    backgroundColor: theme.goldLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  entryCatTextPlain: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.warmBrown,
  },
  entryNumberBadge: {
    backgroundColor: theme.cream,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  entryNumberText: {
    fontSize: 11,
    fontWeight: "700" as const,
    color: theme.taupe,
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    marginBottom: 4,
  },
  entryDesc: {
    fontSize: 13,
    color: theme.darkBrown,
    lineHeight: 19,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  emptySubtext: {
    fontSize: 13,
    color: theme.taupe,
  },
});
