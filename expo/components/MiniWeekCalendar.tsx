import React, { useMemo, useCallback, useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { formatDateKey, getTodayKey, parseDateKey } from "@/utils/date";

interface MiniWeekCalendarProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  weekOffset: number;
  onChangeWeek: (offset: number) => void;
}

const WEEKDAY_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function getWeekDays(weekOffset: number): string[] {
  const today = new Date();
  const currentDay = today.getDay();
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset + weekOffset * 7);

  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(formatDateKey(d));
  }
  return days;
}

function getWeekLabel(days: string[]): string {
  if (days.length === 0) return "";
  const first = parseDateKey(days[0]);
  const last = parseDateKey(days[6]);
  const months = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
  ];
  if (first.getMonth() === last.getMonth()) {
    return `${months[first.getMonth()]} ${first.getFullYear()}`;
  }
  const mShort = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez",
  ];
  if (first.getFullYear() === last.getFullYear()) {
    return `${mShort[first.getMonth()]} – ${mShort[last.getMonth()]} ${first.getFullYear()}`;
  }
  return `${mShort[first.getMonth()]} ${first.getFullYear()} – ${mShort[last.getMonth()]} ${last.getFullYear()}`;
}

const DayCell = React.memo(function DayCell({
  dateKey,
  isSelected,
  isToday,
  isFuture,
  onPress,
}: {
  dateKey: string;
  isSelected: boolean;
  isToday: boolean;
  isFuture: boolean;
  onPress: (key: string) => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const date = parseDateKey(dateKey);
  const dayNum = date.getDate();

  const handlePress = useCallback(() => {
    if (isFuture) return;
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.85,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
    onPress(dateKey);
  }, [dateKey, isFuture, onPress, scaleAnim]);

  return (
    <Animated.View style={[styles.dayCellWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={isFuture ? 1 : 0.7}
        style={[
          styles.dayCell,
          isSelected && styles.dayCellSelected,
          isToday && !isSelected && styles.dayCellToday,
        ]}
        testID={`mini-cal-day-${dateKey}`}
      >
        <Text
          style={[
            styles.dayText,
            isSelected && styles.dayTextSelected,
            isToday && !isSelected && styles.dayTextToday,
            isFuture && styles.dayTextFuture,
          ]}
        >
          {dayNum}
        </Text>
      </TouchableOpacity>
      {isToday && (
        <View style={[styles.todayDot, isSelected && styles.todayDotSelected]} />
      )}
    </Animated.View>
  );
});

export default function MiniWeekCalendar({
  selectedDate,
  onSelectDate,
  weekOffset,
  onChangeWeek,
}: MiniWeekCalendarProps) {
  const todayKey = getTodayKey();
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const days = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const label = useMemo(() => getWeekLabel(days), [days]);

  const animateTransition = useCallback(() => {
    fadeAnim.setValue(0.3);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handlePrev = useCallback(() => {
    void Haptics.selectionAsync();
    animateTransition();
    onChangeWeek(weekOffset - 1);
  }, [weekOffset, onChangeWeek, animateTransition]);

  const handleNext = useCallback(() => {
    void Haptics.selectionAsync();
    animateTransition();
    onChangeWeek(weekOffset + 1);
  }, [weekOffset, onChangeWeek, animateTransition]);

  const handleSelectDate = useCallback(
    (dateKey: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSelectDate(dateKey);
    },
    [onSelectDate]
  );

  const isFutureDate = useCallback(
    (key: string) => {
      return key > todayKey;
    },
    [todayKey]
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handlePrev}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.arrowBtn}
          testID="mini-cal-prev"
        >
          <ChevronLeft size={18} color={theme.warmBrown} />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{label}</Text>
        <TouchableOpacity
          onPress={handleNext}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.arrowBtn}
          testID="mini-cal-next"
        >
          <ChevronRight size={18} color={theme.warmBrown} />
        </TouchableOpacity>
      </View>

      <Animated.View style={[styles.weekRow, { opacity: fadeAnim }]}>
        {days.map((dateKey, idx) => (
          <View key={dateKey} style={styles.dayColumn}>
            <Text style={styles.weekdayLabel}>{WEEKDAY_LABELS[idx]}</Text>
            <DayCell
              dateKey={dateKey}
              isSelected={dateKey === selectedDate}
              isToday={dateKey === todayKey}
              isFuture={isFutureDate(dateKey)}
              onPress={handleSelectDate}
            />
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.marbleLight,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.sand,
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: -0.2,
  },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dayColumn: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  weekdayLabel: {
    fontSize: 10,
    fontWeight: "600" as const,
    color: theme.taupe,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  dayCellWrapper: {
    alignItems: "center",
    gap: 4,
  },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  dayCellSelected: {
    backgroundColor: theme.deepBrown,
  },
  dayCellToday: {
    backgroundColor: theme.cream,
  },
  dayText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: theme.darkBrown,
  },
  dayTextSelected: {
    color: theme.white,
    fontWeight: "700" as const,
  },
  dayTextToday: {
    color: theme.deepBrown,
    fontWeight: "800" as const,
  },
  dayTextFuture: {
    color: theme.taupeLight,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.warmBrown,
  },
  todayDotSelected: {
    backgroundColor: theme.white,
  },
});
