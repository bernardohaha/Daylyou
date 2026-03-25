import React, { useCallback } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Plus, Trash2 } from "lucide-react-native";
import { theme } from "@/constants/colors";

type Props = {
  options: string[];
  archived?: string[];
  onOptionsChange: (next: string[]) => void;
  onArchivedChange?: (next: string[]) => void;
  title?: string;
  /** Se true, remover envia para arquivo (listas tipo leitura) */
  archiveOnRemove?: boolean;
  hint?: string;
};

export default function ActiveListManager({
  options,
  archived = [],
  onOptionsChange,
  onArchivedChange,
  title = "Itens ativos",
  archiveOnRemove = false,
  hint = "O primeiro da lista é sugerido ao completares o hábito.",
}: Props) {
  const setOptionAt = useCallback(
    (index: number, text: string) => {
      const next = [...options];
      next[index] = text;
      onOptionsChange(next);
    },
    [onOptionsChange, options]
  );

  const removeOption = useCallback(
    (index: number) => {
      const removed = options[index];
      const next = options.filter((_, i) => i !== index);
      onOptionsChange(next);
      if (archiveOnRemove && removed?.trim() && onArchivedChange) {
        onArchivedChange([...archived, removed.trim()]);
      }
    },
    [archived, archiveOnRemove, onArchivedChange, onOptionsChange, options]
  );

  const addOption = useCallback(() => {
    onOptionsChange([...options, ""]);
  }, [onOptionsChange, options]);

  const restoreArchived = useCallback(
    (item: string) => {
      if (!onArchivedChange) return;
      onArchivedChange(archived.filter((a) => a !== item));
      onOptionsChange([...options, item]);
    },
    [archived, onArchivedChange, onOptionsChange, options]
  );

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.hint}>{hint}</Text>
      {options.map((opt, index) => (
        <View key={`opt-${index}`} style={styles.row}>
          <TextInput
            style={styles.input}
            value={opt}
            onChangeText={(t) => setOptionAt(index, t)}
            placeholder={`Item ${index + 1}`}
            placeholderTextColor={theme.taupeLight}
          />
          <TouchableOpacity style={styles.iconBtn} onPress={() => removeOption(index)} hitSlop={8}>
            <Trash2 size={18} color={theme.error} />
          </TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity style={styles.addBtn} onPress={addOption} activeOpacity={0.8}>
        <Plus size={18} color={theme.warmBrown} />
        <Text style={styles.addText}>Adicionar item</Text>
      </TouchableOpacity>

      {archived.length > 0 && onArchivedChange ? (
        <View style={styles.archivedBlock}>
          <Text style={styles.archivedTitle}>Arquivo (tocar para repor)</Text>
          <View style={styles.pillRow}>
            {archived.map((item) => (
              <TouchableOpacity key={item} style={styles.archivedPill} onPress={() => restoreArchived(item)}>
                <Text style={styles.archivedPillText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  title: { fontSize: 14, fontWeight: "700" as const, color: theme.deepBrown },
  hint: { fontSize: 12, color: theme.taupe, lineHeight: 17 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: {
    flex: 1,
    backgroundColor: theme.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.errorLight,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  addText: { fontSize: 13, fontWeight: "700" as const, color: theme.warmBrown },
  archivedBlock: { marginTop: 8, gap: 8 },
  archivedTitle: { fontSize: 12, fontWeight: "600" as const, color: theme.taupe },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  archivedPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: theme.cream,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  archivedPillText: { fontSize: 12, color: theme.deepBrown },
});

