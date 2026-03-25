import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Check } from "lucide-react-native";
import { theme } from "@/constants/colors";
import type { HabitDetailConfig, HabitEntry } from "@/types/notebook";
import { detailQuestionLabel } from "@/utils/habitDetail";

type Props = {
  config: HabitDetailConfig;
  /** Título sugerido para active-list (ex.: primeiro livro da lista) */
  activeListPresumed?: string;
  initialValue: HabitEntry["detailValue"];
  onSave: (value: HabitEntry["detailValue"]) => void;
  onDismiss: () => void;
};

export default function HabitDetailInput({
  config,
  activeListPresumed = "",
  initialValue,
  onSave,
  onDismiss,
}: Props) {
  const [multi, setMulti] = useState<string[]>(() =>
    Array.isArray(initialValue) ? [...initialValue] : []
  );
  const [activePhase, setActivePhase] = useState<"confirm" | "pick">(() =>
    config.type === "active-list" && !(activeListPresumed.trim() || (config.options ?? []).filter(Boolean).length)
      ? "pick"
      : "confirm"
  );
  const [pickedActive, setPickedActive] = useState<string>(
    typeof initialValue === "string" ? initialValue : ""
  );
  const [durText, setDurText] = useState(() =>
    typeof initialValue === "number" && (config.type === "duration" || config.type === "quantity")
      ? String(initialValue)
      : ""
  );
  const [ratingVal, setRatingVal] = useState<number>(() =>
    typeof initialValue === "number" && config.type === "rating" ? initialValue : 0
  );
  const [textVal, setTextVal] = useState(() =>
    typeof initialValue === "string" && config.type === "text" ? initialValue : ""
  );

  const maxStars = config.max ?? 5;
  const unit = config.unit ?? "";

  const activeOptions = useMemo(() => {
    const opts = config.options ?? [];
    const arch = config.archived ?? [];
    return opts.filter((o) => o.trim() && !arch.includes(o.trim()));
  }, [config.archived, config.options]);
  const options = config.options ?? [];
  const presumed = activeListPresumed.trim() || activeOptions[0]?.trim() || options[0]?.trim() || "";

  useEffect(() => {
    if (config.type === "active-list" && typeof initialValue === "string" && initialValue) {
      setActivePhase("pick");
    }
  }, [config.type, initialValue]);

  const toggleMulti = useCallback((label: string) => {
    void Haptics.selectionAsync();
    setMulti((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));
  }, []);

  const handleSave = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    switch (config.type) {
      case "multi-select":
        onSave(multi.length ? multi : undefined);
        break;
      case "active-list": {
        const v = pickedActive.trim() || presumed;
        onSave(v || undefined);
        break;
      }
      case "duration":
      case "quantity": {
        const n = parseFloat(durText.replace(",", "."));
        onSave(Number.isFinite(n) ? n : undefined);
        break;
      }
      case "rating":
        onSave(ratingVal > 0 ? ratingVal : undefined);
        break;
      case "text":
        onSave(textVal.trim() || undefined);
        break;
      default:
        onDismiss();
    }
  }, [config.type, durText, multi, onDismiss, onSave, pickedActive, presumed, ratingVal, textVal]);

  const handleIgnore = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDismiss();
  }, [onDismiss]);

  const question = detailQuestionLabel(config.type, presumed || undefined);

  if (config.type === "multi-select") {
    const pills = options.length ? options : [];
    return (
      <View style={styles.panel}>
        <Text style={styles.question}>{question}</Text>
        <View style={styles.pillWrap}>
          {pills.map((pill) => {
            const on = multi.includes(pill);
            return (
              <TouchableOpacity
                key={pill}
                style={[styles.pill, on && styles.pillOn]}
                onPress={() => toggleMulti(pill)}
                activeOpacity={0.85}
              >
                <Text style={[styles.pillText, on && styles.pillTextOn]}>{pill}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleIgnore} activeOpacity={0.85}>
            <Text style={styles.secondaryText}>Ignorar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSave} activeOpacity={0.85}>
            <Check size={16} color={theme.white} strokeWidth={3} />
            <Text style={styles.primaryText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (config.type === "active-list") {
    if (activePhase === "confirm") {
      return (
        <View style={styles.panel}>
          <Text style={styles.question}>{question}</Text>
          <View style={styles.rowGap}>
            <TouchableOpacity
              style={styles.choiceBtn}
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                onSave(presumed.trim() || undefined);
              }}
              activeOpacity={0.88}
            >
              <Text style={styles.choiceBtnText}>Sim, continuo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.choiceBtn, styles.choiceBtnOutline]}
              onPress={() => {
                void Haptics.selectionAsync();
                setActivePhase("pick");
              }}
              activeOpacity={0.88}
            >
              <Text style={[styles.choiceBtnText, styles.choiceBtnTextOutline]}>Mudei de livro</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.linkIgnore} onPress={handleIgnore} hitSlop={12}>
            <Text style={styles.secondaryText}>Ignorar</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View style={styles.panel}>
        <Text style={styles.question}>Qual estás a ler?</Text>
        <View style={styles.pillWrap}>
          {options
            .filter((o) => o.trim())
            .map((book) => {
              const on = pickedActive === book;
              return (
                <TouchableOpacity
                  key={book}
                  style={[styles.pill, on && styles.pillOn]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setPickedActive(book);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.pillText, on && styles.pillTextOn]}>{book}</Text>
                </TouchableOpacity>
              );
            })}
        </View>
        <TextInput
          style={styles.textInput}
          value={pickedActive}
          onChangeText={setPickedActive}
          placeholder="Ou escreve o título…"
          placeholderTextColor={theme.taupeLight}
        />
        <View style={styles.actions}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleIgnore} activeOpacity={0.85}>
            <Text style={styles.secondaryText}>Ignorar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSave} activeOpacity={0.85}>
            <Check size={16} color={theme.white} strokeWidth={3} />
            <Text style={styles.primaryText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (config.type === "duration" || config.type === "quantity") {
    return (
      <View style={styles.panel}>
        <Text style={styles.question}>{question}</Text>
        <View style={styles.inlineRow}>
          <TextInput
            style={[styles.textInput, styles.numberInput]}
            value={durText}
            onChangeText={setDurText}
            placeholder="0"
            placeholderTextColor={theme.taupeLight}
            keyboardType="decimal-pad"
          />
          {unit ? <Text style={styles.unitLabel}>{unit}</Text> : null}
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleIgnore} activeOpacity={0.85}>
            <Text style={styles.secondaryText}>Ignorar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSave} activeOpacity={0.85}>
            <Check size={16} color={theme.white} strokeWidth={3} />
            <Text style={styles.primaryText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (config.type === "rating") {
    return (
      <View style={styles.panel}>
        <Text style={styles.question}>{question}</Text>
        <View style={styles.starsRow}>
          {Array.from({ length: maxStars }, (_, i) => i + 1).map((star) => (
            <TouchableOpacity
              key={star}
              onPress={() => {
                void Haptics.selectionAsync();
                setRatingVal(star);
              }}
              hitSlop={6}
            >
              <Text style={styles.star}>{ratingVal >= star ? "★" : "☆"}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleIgnore} activeOpacity={0.85}>
            <Text style={styles.secondaryText}>Ignorar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSave} activeOpacity={0.85}>
            <Check size={16} color={theme.white} strokeWidth={3} />
            <Text style={styles.primaryText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (config.type === "text") {
    return (
      <View style={styles.panel}>
        <Text style={styles.question}>{question}</Text>
        <TextInput
          style={[styles.textInput, styles.textArea]}
          value={textVal}
          onChangeText={setTextVal}
          placeholder="Opcional…"
          placeholderTextColor={theme.taupeLight}
          multiline
        />
        <View style={styles.actions}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleIgnore} activeOpacity={0.85}>
            <Text style={styles.secondaryText}>Ignorar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSave} activeOpacity={0.85}>
            <Check size={16} color={theme.white} strokeWidth={3} />
            <Text style={styles.primaryText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  panel: {
    paddingTop: 12,
    paddingHorizontal: 4,
    paddingBottom: 4,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.sand,
    marginTop: 4,
  },
  question: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: theme.deepBrown,
  },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: theme.cream,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  pillOn: {
    backgroundColor: theme.successLight,
    borderColor: theme.success,
  },
  pillText: { fontSize: 12, fontWeight: "600" as const, color: theme.deepBrown },
  pillTextOn: { color: theme.success },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 10, marginTop: 4 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: theme.warmBrown,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryText: { fontSize: 13, fontWeight: "700" as const, color: theme.white },
  secondaryBtn: { paddingVertical: 10, paddingHorizontal: 8 },
  secondaryText: { fontSize: 13, fontWeight: "600" as const, color: theme.taupe },
  rowGap: { gap: 10 },
  choiceBtn: {
    backgroundColor: theme.warmBrown,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  choiceBtnOutline: {
    backgroundColor: theme.white,
    borderWidth: 1.5,
    borderColor: theme.warmBrown,
  },
  choiceBtnText: { fontSize: 14, fontWeight: "700" as const, color: theme.white },
  choiceBtnTextOutline: { color: theme.warmBrown },
  linkIgnore: { alignSelf: "flex-start" },
  textInput: {
    backgroundColor: theme.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.deepBrown,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  textArea: { minHeight: 72, textAlignVertical: "top" },
  inlineRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  numberInput: { flex: 0, width: 88, textAlign: "center" as const },
  unitLabel: { fontSize: 15, fontWeight: "700" as const, color: theme.warmBrown },
  starsRow: { flexDirection: "row", gap: 6 },
  star: { fontSize: 32, color: theme.gold },
});
