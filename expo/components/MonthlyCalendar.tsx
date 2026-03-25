import React, { useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { theme } from "@/constants/colors";
import { useNotebooks } from "@/providers/NotebookProvider";
import { getMonthDays, getMonthName, isToday, isFutureDate } from "@/utils/date";

const SCREEN_WIDTH = Dimensions.get("window").width;
const CALENDAR_PADDING = 20;
const CELL_GAP = 4;
const CELL_SIZE = Math.floor((SCREEN_WIDTH - CALENDAR_PADDING * 2 - CELL_GAP * 6) / 7);

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

interface MonthlyCalendarProps {
  year: number;
  month: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string) => void;
}

function CalendarDay({
  dayKey,
  day,
  isCurrentMonth,
  hasEntries,
  entryIntensity,
  dayRating,
  onPress,
}: {
  dayKey: string;
  day: number;
  isCurrentMonth: boolean;
  hasEntries: boolean;
  entryIntensity: number;
  dayRating: number;
  onPress: () => void;
}) {
  const today = isToday(dayKey);
  const future = isFutureDate(dayKey);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const ratingColors = [
    "transparent",
    theme.rating1,
    theme.rating2,
    theme.rating3,
    theme.rating4,
    theme.rating5,
  ];

  const handlePressIn = useCallback(() => {
    Animated.spring(scaleAnim, { toValue: 0.85, useNativeDriver: true }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  }, [scaleAnim]);

  const dotColor = dayRating > 0 ? ratingColors[dayRating] : theme.warmBrown;

  return (
    <Animated.View style={[styles.cellWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={[
          styles.cell,
          today && styles.cellToday,
          !isCurrentMonth && styles.cellOtherMonth,
          future && styles.cellFuture,
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        disabled={future}
        testID={`cal-${dayKey}`}
      >
        <Text
          style={[
            styles.cellText,
            today && styles.cellTextToday,
            !isCurrentMonth && styles.cellTextOther,
            future && styles.cellTextFuture,
          ]}
        >
          {day}
        </Text>
        {hasEntries && isCurrentMonth && !future && (
          <View style={styles.dotRow}>
            <View style={[styles.dot, { backgroundColor: dotColor }]} />
            {entryIntensity > 3 && (
              <View style={[styles.dot, { backgroundColor: dotColor, opacity: 0.5 }]} />
            )}
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const MemoCalendarDay = React.memo(CalendarDay);

export default React.memo(function MonthlyCalendar({
  year,
  month,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: MonthlyCalendarProps) {
  const { notebooks } = useNotebooks();

  const days = useMemo(() => getMonthDays(year, month), [year, month]);

  const handleSelect = useCallback(
    (key: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onSelectDate(key);
    },
    [onSelectDate]
  );

  const handlePrev = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPrevMonth();
  }, [onPrevMonth]);

  const handleNext = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onNextMonth();
  }, [onNextMonth]);

  const getEntryInfo = useCallback(
    (key: string) => {
      const nb = notebooks[key];
      if (!nb) return { hasEntries: false, intensity: 0, rating: 0 };
      const count =
        nb.mood.emotions.length +
        nb.habits.filter((h) => h.completed).length +
        nb.multimedia.length +
        nb.novidades.length +
        nb.social.length;
      return { hasEntries: count > 0 || nb.dayRating > 0, intensity: count, rating: nb.dayRating };
    },
    [notebooks]
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handlePrev} style={styles.navButton} testID="cal-prev">
          <ChevronLeft size={20} color={theme.deepBrown} />
        </TouchableOpacity>
        <View style={styles.monthLabel}>
          <Text style={styles.monthText}>{getMonthName(month)}</Text>
          <Text style={styles.yearText}>{year}</Text>
        </View>
        <TouchableOpacity onPress={handleNext} style={styles.navButton} testID="cal-next">
          <ChevronRight size={20} color={theme.deepBrown} />
        </TouchableOpacity>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((wd, i) => (
          <View key={i} style={styles.weekdayCell}>
            <Text style={styles.weekdayText}>{wd}</Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {days.map((d) => {
          const info = getEntryInfo(d.key);
          return (
            <MemoCalendarDay
              key={d.key}
              dayKey={d.key}
              day={d.day}
              isCurrentMonth={d.isCurrentMonth}
              hasEntries={info.hasEntries}
              entryIntensity={info.intensity}
              dayRating={info.rating}
              onPress={() => handleSelect(d.key)}
            />
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    backgroundColor: theme.white,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 12,
    shadowColor: theme.cardShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: theme.sand,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: theme.cream,
    alignItems: "center",
    justifyContent: "center",
  },
  monthLabel: {
    alignItems: "center",
  },
  monthText: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: theme.deepBrown,
    letterSpacing: -0.3,
  },
  yearText: {
    fontSize: 12,
    color: theme.taupe,
    marginTop: 1,
  },
  weekdayRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 8,
  },
  weekdayCell: {
    width: CELL_SIZE,
    alignItems: "center",
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: theme.taupeLight,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
  },
  cellWrapper: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    marginVertical: 2,
  },
  cell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  cellToday: {
    backgroundColor: theme.warmBrown,
  },
  cellOtherMonth: {
    opacity: 0.3,
  },
  cellFuture: {
    opacity: 0.2,
  },
  cellText: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: theme.deepBrown,
  },
  cellTextToday: {
    color: theme.white,
    fontWeight: "700" as const,
  },
  cellTextOther: {
    color: theme.taupeLight,
  },
  cellTextFuture: {
    color: theme.taupeLight,
  },
  dotRow: {
    flexDirection: "row",
    gap: 2,
    marginTop: 2,
    position: "absolute" as const,
    bottom: 5,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
