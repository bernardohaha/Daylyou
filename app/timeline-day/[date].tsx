import React, { useMemo, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Check, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import {
  GestureDetector,
  Gesture,
} from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
  withSpring,
} from "react-native-reanimated";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { CATEGORY_COLOR_MAP, QUICK_CATEGORIES } from "@/constants/notebook";
import { TimelineEntry, DayPart, TimelineCategory } from "@/types/notebook";
import QuickRegistrationModal from "@/components/QuickRegistrationModal";

const BLOCKS: { key: DayPart; label: string; emoji: string; hours: string[] }[] = [
  {
    key: "morning",
    label: "MANHÃ",
    emoji: "🌅",
    hours: ["05:00", "06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00"],
  },
  {
    key: "afternoon",
    label: "TARDE",
    emoji: "☀️",
    hours: ["13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"],
  },
  {
    key: "night",
    label: "NOITE",
    emoji: "🌙",
    hours: ["21:00", "22:00", "23:00", "00:00", "01:00", "02:00", "03:00", "04:00"],
  },
];

export default function TimelineDayOrganizerScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const router = useRouter();
  const { getOrCreateNotebook, updateTimelineEntry } = useNotebooks();
  const notebook = getOrCreateNotebook(date);

  const [expandedBlock, setExpandedBlock] = useState<DayPart | null>(null);
  const [draggingEntry, setDraggingEntry] = useState<TimelineEntry | null>(null);
  const [highlightedBlock, setHighlightedBlock] = useState<DayPart | null>(null);
  const [tapEntry, setTapEntry] = useState<TimelineEntry | null>(null);
  const [slotPick, setSlotPick] = useState<{ hour: string; block: DayPart } | null>(null);
  const [quickModal, setQuickModal] = useState<{ category: TimelineCategory; hour: string; block: DayPart } | null>(null);

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const blockLayouts = useRef<Record<DayPart, { y: number; height: number }>>({
    morning: { y: 0, height: 0 },
    afternoon: { y: 0, height: 0 },
    night: { y: 0, height: 0 },
  });
  const scrollY = useRef(0);

  // Entradas sem dayPart e sem time → pool
  const poolEntries = useMemo(
    () => notebook.timeline.filter((e) => !e.dayPart && (!e.time || e.time === "")),
    [notebook.timeline]
  );

  // Entradas por bloco (têm dayPart mas não time exacto)
  const blockEntries = useMemo(() => {
    const map: Record<DayPart, TimelineEntry[]> = { morning: [], afternoon: [], night: [] };
    notebook.timeline
      .filter((e) => e.dayPart && (!e.time || e.time === ""))
      .forEach((e) => map[e.dayPart!].push(e));
    return map;
  }, [notebook.timeline]);

  // Entradas com hora exacta por bloco
  const hourEntries = useMemo(() => {
    const map: Record<DayPart, TimelineEntry[]> = { morning: [], afternoon: [], night: [] };
    notebook.timeline
      .filter((e) => e.time && e.time !== "")
      .forEach((e) => {
        const hour = parseInt(e.time.split(":")[0], 10);
        if (hour >= 5 && hour < 13) map.morning.push(e);
        else if (hour >= 13 && hour < 21) map.afternoon.push(e);
        else map.night.push(e);
      });
    return map;
  }, [notebook.timeline]);

  function assignToBlock(entry: TimelineEntry, dayPart: DayPart) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateTimelineEntry(date, entry.id, { dayPart, time: "" });
  }

  function assignToHour(entry: TimelineEntry, hour: string) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const block = BLOCKS.find((b) => b.hours.includes(hour));
    updateTimelineEntry(date, entry.id, { time: hour, dayPart: block?.key });
  }

  function handleDragStart(entry: TimelineEntry, x: number, y: number) {
    setDraggingEntry(entry);
    dragX.value = x;
    dragY.value = y;
  }

  function handleDragMove(x: number, y: number) {
    dragX.value = x;
    dragY.value = y;
    const adjustedY = y + scrollY.current;
    let found: DayPart | null = null;
    for (const block of BLOCKS) {
      const layout = blockLayouts.current[block.key];
      if (adjustedY >= layout.y && adjustedY <= layout.y + layout.height) {
        found = block.key;
        break;
      }
    }
    setHighlightedBlock(found);
  }

  function handleDragEnd() {
    if (draggingEntry && highlightedBlock) {
      assignToBlock(draggingEntry, highlightedBlock);
    }
    setDraggingEntry(null);
    setHighlightedBlock(null);
  }

  const ghostStyle = useAnimatedStyle(() => ({
    position: "absolute",
    left: dragX.value - 60,
    top: dragY.value - 20,
    opacity: draggingEntry ? 0.85 : 0,
    pointerEvents: "none" as any,
    zIndex: 999,
  }));

  return (
    <>
      <Stack.Screen
        options={{
          title: "Organizar dia",
          headerShown: true,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={{ padding: 8 }}>
              <X size={22} color={theme.deepBrown} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                router.back();
              }}
              style={{ padding: 8 }}
            >
              <Check size={22} color={theme.warmBrown} />
            </TouchableOpacity>
          ),
        }}
      />

      <View style={{ flex: 1 }}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }}
          scrollEventThrottle={16}
        >
          {/* POOL */}
          {poolEntries.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Por colocar</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {poolEntries.map((entry) => (
                    <DraggableChip
                      key={entry.id}
                      entry={entry}
                      onDragStart={handleDragStart}
                      onDragMove={handleDragMove}
                      onDragEnd={handleDragEnd}
                      onTap={(e) => setTapEntry(e)}
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
          )}

          {/* BLOCOS */}
          {BLOCKS.map((block) => (
            <DayBlock
              key={block.key}
              block={block}
              entries={blockEntries[block.key]}
              hourEntries={hourEntries[block.key]}
              expanded={expandedBlock === block.key}
              highlighted={highlightedBlock === block.key}
              onToggleExpand={() =>
                setExpandedBlock(expandedBlock === block.key ? null : block.key)
              }
              onAssignHour={assignToHour}
              onHourPress={(hour, blockKey) => setSlotPick({ hour, block: blockKey })}
              onLayout={(e) => {
                blockLayouts.current[block.key] = {
                  y: e.nativeEvent.layout.y,
                  height: e.nativeEvent.layout.height,
                };
              }}
            />
          ))}
        </ScrollView>

        {/* Ghost chip overlay */}
        {draggingEntry && (
          <Animated.View style={ghostStyle} pointerEvents="none">
            <EntryChip entry={draggingEntry} />
          </Animated.View>
        )}

        {/* Picker de categoria para slot horário */}
        {slotPick && (
          <View style={styles.tapOverlay}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              onPress={() => setSlotPick(null)}
              activeOpacity={1}
            />
            <View style={styles.tapModal}>
              <Text style={styles.tapModalTitle}>⏰ {slotPick.hour.slice(0, 2)}h — O que fizeste?</Text>
              <View style={styles.categoryGrid}>
                {QUICK_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.key}
                    style={[styles.categoryCell, { backgroundColor: cat.colorLight }]}
                    onPress={() => {
                      setQuickModal({ category: cat.key as TimelineCategory, hour: slotPick.hour, block: slotPick.block });
                      setSlotPick(null);
                    }}
                  >
                    <Text style={styles.categoryCellEmoji}>{cat.emoji}</Text>
                    <Text style={[styles.categoryCellLabel, { color: cat.color }]}>{cat.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity onPress={() => setSlotPick(null)} style={styles.tapModalCancel}>
                <Text style={styles.tapModalCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* QuickRegistrationModal com hora pré-preenchida */}
        {quickModal && (
          <QuickRegistrationModal
            visible
            category={quickModal.category}
            date={date}
            defaultTime={quickModal.hour}
            defaultDayPart={quickModal.block}
            onClose={() => setQuickModal(null)}
            onSaved={() => setQuickModal(null)}
          />
        )}

        {/* Modal de atribuição por tap */}
        {tapEntry && (
          <View style={styles.tapOverlay}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              onPress={() => setTapEntry(null)}
              activeOpacity={1}
            />
            <View style={styles.tapModal}>
              <Text style={styles.tapModalTitle}>
                {tapEntry.emoji ?? "📌"} {tapEntry.title}
              </Text>
              <Text style={styles.tapModalSub}>Quando aconteceu?</Text>
              {BLOCKS.map((b) => (
                <TouchableOpacity
                  key={b.key}
                  style={styles.tapModalOption}
                  onPress={() => {
                    assignToBlock(tapEntry, b.key);
                    setTapEntry(null);
                  }}
                >
                  <Text style={styles.tapModalOptionText}>{b.emoji} {b.label}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={() => setTapEntry(null)} style={styles.tapModalCancel}>
                <Text style={styles.tapModalCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </>
  );
}

// --- Sub-componentes ---

function EntryChip({ entry }: { entry: TimelineEntry }) {
  const color = CATEGORY_COLOR_MAP[entry.category];
  return (
    <View style={[styles.chip, { backgroundColor: color?.colorLight ?? "#F0F0F0" }]}>
      <Text style={styles.chipEmoji}>{entry.emoji ?? color?.emoji ?? "📌"}</Text>
      <Text style={[styles.chipText, { color: color?.color ?? "#333" }]} numberOfLines={1}>
        {entry.title}
      </Text>
    </View>
  );
}

function DraggableChip({
  entry,
  onDragStart,
  onDragMove,
  onDragEnd,
  onTap,
}: {
  entry: TimelineEntry;
  onDragStart: (entry: TimelineEntry, x: number, y: number) => void;
  onDragMove: (x: number, y: number) => void;
  onDragEnd: () => void;
  onTap: (entry: TimelineEntry) => void;
}) {
  const color = CATEGORY_COLOR_MAP[entry.category];
  const scale = useSharedValue(1);

  const longPress = Gesture.LongPress()
    .minDuration(350)
    .onStart((e) => {
      scale.value = withSpring(1.05);
      runOnJS(onDragStart)(entry, e.absoluteX, e.absoluteY);
    });

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      runOnJS(onDragMove)(e.absoluteX, e.absoluteY);
    })
    .onEnd(() => {
      scale.value = withSpring(1);
      runOnJS(onDragEnd)();
    });

  const tap = Gesture.Tap().onEnd(() => {
    runOnJS(onTap)(entry);
  });

  const composed = Gesture.Exclusive(Gesture.Simultaneous(longPress, pan), tap);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={[styles.chip, { backgroundColor: color?.colorLight ?? "#F0F0F0" }, animStyle]}>
        <Text style={styles.chipEmoji}>{entry.emoji ?? color?.emoji ?? "📌"}</Text>
        <Text style={[styles.chipText, { color: color?.color ?? "#333" }]} numberOfLines={1}>
          {entry.title}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}

function DayBlock({
  block,
  entries,
  hourEntries,
  expanded,
  highlighted,
  onToggleExpand,
  onAssignHour,
  onHourPress,
  onLayout,
}: {
  block: typeof BLOCKS[0];
  entries: TimelineEntry[];
  hourEntries: TimelineEntry[];
  expanded: boolean;
  highlighted: boolean;
  onToggleExpand: () => void;
  onAssignHour: (entry: TimelineEntry, hour: string) => void;
  onHourPress: (hour: string, block: DayPart) => void;
  onLayout: (e: any) => void;
}) {
  const totalCount = entries.length + hourEntries.length;
  return (
    <View
      style={[styles.block, highlighted && styles.blockHighlighted]}
      onLayout={onLayout}
    >
      <TouchableOpacity style={styles.blockHeader} onPress={onToggleExpand} activeOpacity={0.7}>
        <Text style={styles.blockEmoji}>{block.emoji}</Text>
        <Text style={styles.blockLabel}>{block.label}</Text>
        {totalCount > 0 && (
          <View style={styles.blockBadge}>
            <Text style={styles.blockBadgeText}>{totalCount}</Text>
          </View>
        )}
        <Text style={styles.blockChevron}>{expanded ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      {/* Entradas do bloco (sem hora exacta) */}
      {entries.map((entry) => {
        const color = CATEGORY_COLOR_MAP[entry.category];
        return (
          <View key={entry.id} style={styles.blockEntry}>
            <Text style={styles.blockEntryEmoji}>{entry.emoji ?? color?.emoji ?? "📌"}</Text>
            <Text style={styles.blockEntryText}>{entry.title}</Text>
          </View>
        );
      })}

      {/* Camada 2: slots horários */}
      {expanded && block.hours.map((hour) => {
        const entriesAtHour = hourEntries.filter((e) => e.time === hour);
        const isEmpty = entriesAtHour.length === 0;
        return (
          <TouchableOpacity
            key={hour}
            style={styles.hourSlot}
            onPress={() => { if (isEmpty) onHourPress(hour, block.key); }}
            activeOpacity={isEmpty ? 0.6 : 1}
          >
            <Text style={styles.hourLabel}>{hour.slice(0, 2)}h</Text>
            {isEmpty ? (
              <Text style={styles.hourEmptyHint}>+ adicionar</Text>
            ) : entriesAtHour.map((e) => {
              const color = CATEGORY_COLOR_MAP[e.category];
              return (
                <View key={e.id} style={styles.hourEntry}>
                  <Text style={styles.hourEntryText}>{e.emoji ?? color?.emoji ?? "📌"} {e.title}</Text>
                </View>
              );
            })}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.marble },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 12, color: theme.taupe, fontWeight: "600", letterSpacing: 1 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  chipEmoji: { fontSize: 16 },
  chipText: { fontSize: 14, fontWeight: "500", maxWidth: 100 },
  block: {
    borderRadius: 16,
    backgroundColor: theme.cream,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  blockHighlighted: { borderColor: theme.warmBrown },
  blockHeader: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  blockEmoji: { fontSize: 20 },
  blockLabel: { flex: 1, fontSize: 15, fontWeight: "700", color: theme.deepBrown, letterSpacing: 1 },
  blockBadge: {
    backgroundColor: theme.warmBrown,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  blockBadgeText: { color: theme.white, fontSize: 12, fontWeight: "700" },
  blockChevron: { fontSize: 12, color: theme.taupe },
  blockEntry: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.sand,
    gap: 8,
  },
  blockEntryEmoji: { fontSize: 16 },
  blockEntryText: { fontSize: 14, color: theme.deepBrown, flex: 1 },
  hourSlot: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: theme.sand,
    gap: 12,
  },
  hourLabel: { width: 32, fontSize: 13, color: theme.taupe, fontWeight: "600" },
  hourEntry: { flex: 1 },
  hourEntryText: { fontSize: 14, color: theme.deepBrown },
  hourEmptyHint: { fontSize: 13, color: theme.taupeLight, fontStyle: "italic" },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryCell: {
    width: "30%" as any,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    gap: 4,
  },
  categoryCellEmoji: { fontSize: 20 },
  categoryCellLabel: { fontSize: 11, fontWeight: "600", textAlign: "center" },
  // Modal de tap
  tapOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(59, 47, 47, 0.4)",
    justifyContent: "flex-end",
    zIndex: 1000,
  },
  tapModal: {
    backgroundColor: theme.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    gap: 12,
  },
  tapModalTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.deepBrown,
  },
  tapModalSub: {
    fontSize: 13,
    color: theme.taupe,
    marginBottom: 4,
  },
  tapModalOption: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: theme.cream,
    borderRadius: 12,
  },
  tapModalOptionText: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.deepBrown,
  },
  tapModalCancel: {
    paddingVertical: 14,
    alignItems: "center",
  },
  tapModalCancelText: {
    fontSize: 15,
    color: theme.taupe,
  },
});
