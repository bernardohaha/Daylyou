import React, { useState, useCallback, useEffect, useRef } from "react";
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
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { ArrowLeft, Check, Mic, Square, Play, Trash2 } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { EMOTIONS, INTENSITY_LEVELS } from "@/constants/notebook";
import { IntensityLevel } from "@/types/notebook";
import EmotionPill from "@/components/EmotionPill";

export default function MoodPage() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, updateMood } = useNotebooks();
  const nb = getOrCreateNotebook(date);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [selectedEmotions, setSelectedEmotions] = useState<string[]>(nb.mood.emotions);
  const [intensities, setIntensities] = useState<Record<string, IntensityLevel>>(nb.mood.intensities ?? {});
  const [note, setNote] = useState(nb.mood.note ?? "");
  const [voiceNoteUri, setVoiceNoteUri] = useState<string | undefined>(nb.mood.voiceNoteUri);

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [fadeAnim]);

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
      }
    };
  }, [sound]);

  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRecording, pulseAnim]);

  const handleToggle = useCallback((label: string) => {
    setSelectedEmotions((prev) => {
      if (prev.includes(label)) {
        setIntensities((pi) => {
          const next = { ...pi };
          delete next[label];
          return next;
        });
        return prev.filter((e) => e !== label);
      }
      return [...prev, label];
    });
  }, []);

  const handleIntensity = useCallback((label: string, level: IntensityLevel) => {
    setIntensities((prev) => ({ ...prev, [label]: level }));
  }, []);

  const startRecording = useCallback(async () => {
    try {
      console.log("[Mood] Requesting audio permissions");
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permissão necessária", "Precisamos de acesso ao microfone para gravar notas de voz.");
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
      setIsRecording(true);
      setRecordingDuration(0);
      recordingTimer.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      console.log("[Mood] Recording started");
    } catch (err) {
      console.error("[Mood] Failed to start recording", err);
      Alert.alert("Erro", "Não foi possível iniciar a gravação.");
    }
  }, []);

  const stopRecording = useCallback(async () => {
    if (!recording) return;
    try {
      console.log("[Mood] Stopping recording");
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
        recordingTimer.current = null;
      }
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = recording.getURI();
      setRecording(null);
      if (uri) {
        setVoiceNoteUri(uri);
        console.log("[Mood] Recording saved at", uri);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      console.error("[Mood] Failed to stop recording", err);
    }
  }, [recording]);

  const playVoiceNote = useCallback(async () => {
    if (!voiceNoteUri) return;
    try {
      if (sound) {
        await sound.unloadAsync();
        setSound(null);
        setIsPlaying(false);
        return;
      }
      const { sound: s } = await Audio.Sound.createAsync({ uri: voiceNoteUri });
      setSound(s);
      setIsPlaying(true);
      s.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
          setSound(null);
        }
      });
      await s.playAsync();
    } catch (err) {
      console.error("[Mood] Failed to play voice note", err);
    }
  }, [voiceNoteUri, sound]);

  const deleteVoiceNote = useCallback(() => {
    setVoiceNoteUri(undefined);
    if (sound) {
      sound.unloadAsync();
      setSound(null);
    }
    setIsPlaying(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [sound]);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const handleSave = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateMood(date, {
      emotions: selectedEmotions,
      intensities: Object.keys(intensities).length > 0 ? intensities : undefined,
      note: note.trim() || undefined,
      voiceNoteUri,
    });
    router.back();
  }, [date, selectedEmotions, intensities, note, voiceNoteUri, updateMood, router]);

  const showVoiceRecorder = Platform.OS !== "web";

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
              <Text style={styles.headerIcon}>🌙</Text>
              <Text style={styles.headerTitle}>Mood</Text>
            </View>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} testID="save">
              <Check size={20} color={theme.white} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.question}>Como te sentiste hoje?</Text>
            <Text style={styles.subtitle}>Seleciona emoções e define a intensidade</Text>

            <View style={styles.pillsGrid}>
              {EMOTIONS.map((e) => (
                <EmotionPill
                  key={e.label}
                  label={e.label}
                  emoji={e.emoji}
                  selected={selectedEmotions.includes(e.label)}
                  intensity={intensities[e.label]}
                  onToggle={handleToggle}
                  onIntensity={handleIntensity}
                />
              ))}
            </View>

            {selectedEmotions.length > 0 && (
              <View style={styles.selectedSection}>
                <Text style={styles.selectedLabel}>
                  {selectedEmotions.length} emoção{selectedEmotions.length > 1 ? "ões" : ""} selecionada{selectedEmotions.length > 1 ? "s" : ""}
                </Text>
                <View style={styles.intensityLegend}>
                  {INTENSITY_LEVELS.map((l) => (
                    <View key={l.key} style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                      <Text style={styles.legendText}>{l.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {showVoiceRecorder && (
              <View style={styles.voiceSection}>
                <Text style={styles.noteLabel}>Nota de voz</Text>
                {!voiceNoteUri && !isRecording && (
                  <TouchableOpacity style={styles.recordBtn} onPress={startRecording} testID="record-voice">
                    <Mic size={20} color={theme.white} />
                    <Text style={styles.recordBtnText}>Gravar nota de voz</Text>
                  </TouchableOpacity>
                )}
                {isRecording && (
                  <View style={styles.recordingRow}>
                    <Animated.View style={[styles.recordingIndicator, { transform: [{ scale: pulseAnim }] }]}>
                      <View style={styles.recordingDot} />
                    </Animated.View>
                    <Text style={styles.recordingTime}>{formatDuration(recordingDuration)}</Text>
                    <TouchableOpacity style={styles.stopBtn} onPress={stopRecording} testID="stop-recording">
                      <Square size={16} color={theme.white} fill={theme.white} />
                    </TouchableOpacity>
                  </View>
                )}
                {voiceNoteUri && !isRecording && (
                  <View style={styles.voiceNoteCard}>
                    <TouchableOpacity style={styles.playBtn} onPress={playVoiceNote} testID="play-voice">
                      <Play size={18} color={theme.white} fill={isPlaying ? theme.white : "transparent"} />
                    </TouchableOpacity>
                    <View style={styles.voiceWave}>
                      {Array.from({ length: 20 }).map((_, i) => (
                        <View
                          key={i}
                          style={[
                            styles.waveBar,
                            { height: 6 + Math.sin(i * 0.8) * 12 + Math.random() * 4 },
                          ]}
                        />
                      ))}
                    </View>
                    <TouchableOpacity style={styles.deleteVoiceBtn} onPress={deleteVoiceNote} testID="delete-voice">
                      <Trash2 size={16} color={theme.error} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            <View style={styles.noteSection}>
              <Text style={styles.noteLabel}>Nota escrita (opcional)</Text>
              <TextInput
                style={styles.noteInput}
                value={note}
                onChangeText={setNote}
                placeholder="O que causou estas emoções..."
                placeholderTextColor={theme.taupeLight}
                multiline
                textAlignVertical="top"
                testID="mood-note"
              />
            </View>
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
    backgroundColor: theme.marble,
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
  saveBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.warmBrown,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  question: {
    fontSize: 24,
    fontWeight: "800" as const,
    color: theme.deepBrown,
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: theme.taupe,
    marginBottom: 24,
  },
  pillsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  selectedSection: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: theme.cream,
    borderRadius: 12,
    alignItems: "center",
    gap: 8,
  },
  selectedLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: theme.warmBrown,
  },
  intensityLegend: {
    flexDirection: "row",
    gap: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    color: theme.darkBrown,
    fontWeight: "500" as const,
  },
  voiceSection: {
    marginTop: 28,
  },
  recordBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: theme.darkBrown,
    borderRadius: 16,
    paddingVertical: 14,
  },
  recordBtnText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.white,
  },
  recordingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    backgroundColor: theme.cream,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1.5,
    borderColor: theme.error,
  },
  recordingIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(196, 123, 123, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.error,
  },
  recordingTime: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    fontVariant: ["tabular-nums"],
  },
  stopBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.error,
    alignItems: "center",
    justifyContent: "center",
  },
  voiceNoteCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.cream,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.warmBrown,
    alignItems: "center",
    justifyContent: "center",
  },
  voiceWave: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    height: 30,
  },
  waveBar: {
    width: 3,
    borderRadius: 1.5,
    backgroundColor: theme.taupe,
  },
  deleteVoiceBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.errorLight,
    alignItems: "center",
    justifyContent: "center",
  },
  noteSection: {
    marginTop: 28,
  },
  noteLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: theme.deepBrown,
    marginBottom: 8,
  },
  noteInput: {
    backgroundColor: theme.white,
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    color: theme.deepBrown,
    minHeight: 100,
    borderWidth: 1,
    borderColor: theme.sand,
    lineHeight: 22,
  },
});
