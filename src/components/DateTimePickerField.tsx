import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ModalSheet } from '@/components/ModalSheet';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const QUICK_HOURS = [9, 12, 14, 16, 18, 20, 22];
const HOURS_LIST = Array.from({ length: 24 }, (_, i) => i);
const MINUTES_LIST = Array.from({ length: 60 }, (_, i) => i);

const WHEEL_ITEM_HEIGHT = 40;
const WHEEL_VISIBLE_ITEMS = 3;
const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ITEMS;
const WHEEL_PAD = WHEEL_ITEM_HEIGHT;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatReadableDate(date: Date): string {
  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (isSameDay(date, today)) return 'Hoy';
  if (isSameDay(date, tomorrow)) return 'Mañana';

  return date.toLocaleDateString('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function formatReadableTime(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

interface WheelColumnProps {
  label: string;
  values: number[];
  selectedValue: number;
  onSelect: (val: number) => void;
  scrollRef: React.RefObject<ComponentRef<typeof ScrollView> | null>;
}

function WheelColumn({
  label,
  values,
  selectedValue,
  onSelect,
  scrollRef,
}: WheelColumnProps) {
  const handleScrollSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.max(0, Math.min(values.length - 1, Math.round(y / WHEEL_ITEM_HEIGHT)));
    const nextVal = values[idx];
    if (nextVal !== selectedValue) {
      onSelect(nextVal);
    }
  };

  return (
    <View style={styles.wheelCol}>
      <Text style={styles.timeUnitLabel}>{label}</Text>
      <View style={styles.wheelFrame}>
        <View pointerEvents="none" style={styles.wheelHighlightBand} />
        <ScrollView
          ref={scrollRef}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={WHEEL_ITEM_HEIGHT}
          decelerationRate="fast"
          contentContainerStyle={{ paddingVertical: WHEEL_PAD }}
          onMomentumScrollEnd={handleScrollSettle}
          onScrollEndDrag={handleScrollSettle}
        >
          {values.map((val, idx) => {
            const active = val === selectedValue;
            return (
              <Pressable
                key={val}
                onPress={() => {
                  onSelect(val);
                  scrollRef.current?.scrollTo({
                    y: idx * WHEEL_ITEM_HEIGHT,
                    animated: true,
                  });
                }}
                style={styles.wheelItem}
              >
                <Text style={[styles.wheelItemText, active && styles.wheelItemTextActive]}>
                  {pad2(val)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

export interface DateTimePickerFieldProps {
  label: string;
  value: Date;
  onChange: (next: Date) => void;
  minimumDate?: Date;
  containerStyle?: StyleProp<ViewStyle>;
  modalTitle?: string;
}

export function DateTimePickerField({
  label,
  value,
  onChange,
  minimumDate,
  containerStyle,
  modalTitle,
}: DateTimePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => new Date(value.getTime()));
  const [viewYear, setViewYear] = useState(() => value.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => value.getMonth());

  const hourScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const minuteScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const scrollWheelsTo = (hour: number, minute: number, animated: boolean) => {
    hourScrollRef.current?.scrollTo({ y: hour * WHEEL_ITEM_HEIGHT, animated });
    minuteScrollRef.current?.scrollTo({ y: minute * WHEEL_ITEM_HEIGHT, animated });
  };

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      scrollWheelsTo(draft.getHours(), draft.getMinutes(), false);
    }, 60);
    return () => clearTimeout(timer);
    // Only position wheels when the modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const openPicker = () => {
    const safe = Number.isNaN(value.getTime()) ? new Date() : new Date(value.getTime());
    setDraft(safe);
    setViewYear(safe.getFullYear());
    setViewMonth(safe.getMonth());
    setOpen(true);
  };

  const today = useMemo(() => startOfDay(new Date()), []);
  const minDay = useMemo(
    () => (minimumDate ? startOfDay(minimumDate) : null),
    [minimumDate]
  );

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;

    const cells: (Date | null)[] = [];
    for (let i = 0; i < leadingBlanks; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(new Date(viewYear, viewMonth, day));
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDay = (dayDate: Date) => {
    const next = new Date(draft.getTime());
    next.setFullYear(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate());
    setDraft(next);
  };

  const selectHour = (hour: number) => {
    const next = new Date(draft.getTime());
    next.setHours(hour);
    setDraft(next);
  };

  const selectMinute = (minute: number) => {
    const next = new Date(draft.getTime());
    next.setMinutes(minute, 0, 0);
    setDraft(next);
  };

  const selectQuickHour = (hour: number) => {
    const next = new Date(draft.getTime());
    next.setHours(hour, 0, 0, 0);
    setDraft(next);
    scrollWheelsTo(hour, 0, true);
  };

  const handleConfirm = () => {
    onChange(new Date(draft.getTime()));
    setOpen(false);
  };

  const safeValue = Number.isNaN(value.getTime()) ? new Date() : value;

  return (
    <View style={[styles.wrap, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={openPicker}
        style={({ pressed }) => [styles.trigger, pressed && styles.triggerPressed]}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatReadableDate(safeValue)} ${formatReadableTime(safeValue)}`}
      >
        <View style={styles.iconBox}>
          <Icon name="calendar" size={16} color={Colors.lilac} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.dateText} numberOfLines={1}>
            {formatReadableDate(safeValue)}
          </Text>
          <Text style={styles.timeText} numberOfLines={1}>
            {formatReadableTime(safeValue)} hrs
          </Text>
        </View>
        <Icon name="chevronRight" size={15} color={Colors.textSecondary} />
      </Pressable>

      <ModalSheet
        visible={open}
        title={modalTitle ?? label}
        subtitle="Elige el día y desliza para seleccionar la hora"
        onClose={() => setOpen(false)}
      >
        {/* Month Header */}
        <View style={styles.monthHeader}>
          <Pressable
            onPress={goPrevMonth}
            style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.72 }]}
            accessibilityRole="button"
            accessibilityLabel="Mes anterior"
          >
            <Icon name="arrowBack" size={16} color={Colors.text} />
          </Pressable>
          <Text style={styles.monthTitle}>
            {MONTHS_ES[viewMonth]} {viewYear}
          </Text>
          <Pressable
            onPress={goNextMonth}
            style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.72 }]}
            accessibilityRole="button"
            accessibilityLabel="Mes siguiente"
          >
            <Icon name="arrowForward" size={16} color={Colors.text} />
          </Pressable>
        </View>

        {/* Weekday Labels */}
        <View style={styles.weekRow}>
          {WEEKDAYS.map((wd) => (
            <Text key={wd} style={styles.weekLabel}>
              {wd}
            </Text>
          ))}
        </View>

        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <View key={`blank-${idx}`} style={styles.dayCell} />;
            }
            const isSelected = isSameDay(cell, draft);
            const isToday = isSameDay(cell, today);
            const isDisabled = Boolean(minDay && cell.getTime() < minDay.getTime());

            return (
              <View key={cell.toISOString()} style={styles.dayCell}>
                <Pressable
                  disabled={isDisabled}
                  onPress={() => selectDay(cell)}
                  style={({ pressed }) => [
                    styles.dayBtn,
                    isToday && !isSelected && styles.dayBtnToday,
                    isSelected && styles.dayBtnSelected,
                    isDisabled && styles.dayBtnDisabled,
                    pressed && !isDisabled && { opacity: 0.75 },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isToday && !isSelected && styles.dayTextToday,
                      isSelected && styles.dayTextSelected,
                      isDisabled && styles.dayTextDisabled,
                    ]}
                  >
                    {cell.getDate()}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        {/* Time Scroll Wheels + Quick Presets */}
        <View style={styles.timeSection}>
          <Text style={styles.sectionMiniLabel}>Hora rápida</Text>
          <View style={styles.quickHoursRow}>
            {QUICK_HOURS.map((h) => {
              const active = draft.getHours() === h && draft.getMinutes() === 0;
              return (
                <Pressable
                  key={h}
                  onPress={() => selectQuickHour(h)}
                  style={[styles.hourChip, active && styles.hourChipActive]}
                >
                  <Text style={[styles.hourChipText, active && styles.hourChipTextActive]}>
                    {pad2(h)}:00
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.wheelsRow}>
            <WheelColumn
              label="Hora (00–23)"
              values={HOURS_LIST}
              selectedValue={draft.getHours()}
              onSelect={selectHour}
              scrollRef={hourScrollRef}
            />

            <Text style={styles.timeColon}>:</Text>

            <WheelColumn
              label="Minutos (00–59)"
              values={MINUTES_LIST}
              selectedValue={draft.getMinutes()}
              onSelect={selectMinute}
              scrollRef={minuteScrollRef}
            />
          </View>
        </View>

        <Button
          label={`Confirmar · ${formatReadableDate(draft)}, ${formatReadableTime(draft)}`}
          icon="check"
          variant="brand"
          pill
          size="lg"
          fullWidth
          onPress={handleConfirm}
        />
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.2,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 54,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 8,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  triggerPressed: {
    opacity: 0.82,
    borderColor: Colors.lilac,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    textTransform: 'capitalize',
  },
  timeText: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.sky,
    marginTop: 1,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  dayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnToday: {
    borderWidth: 1,
    borderColor: Colors.skyBorder,
    backgroundColor: Colors.skySoft,
  },
  dayBtnSelected: {
    backgroundColor: Colors.lilac,
  },
  dayBtnDisabled: {
    opacity: 0.28,
  },
  dayText: {
    ...Typography.numeric,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  dayTextToday: {
    color: Colors.sky,
    fontWeight: '700',
  },
  dayTextSelected: {
    color: '#0A0A0A',
    fontWeight: '800',
  },
  dayTextDisabled: {
    color: Colors.textSecondary,
  },
  timeSection: {
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.md,
  },
  sectionMiniLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  quickHoursRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  hourChip: {
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hourChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.lilac,
  },
  hourChipText: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  hourChipTextActive: {
    color: Colors.lilac,
    fontWeight: '700',
  },
  wheelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    marginTop: 4,
  },
  wheelCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  timeUnitLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  wheelFrame: {
    width: '100%',
    height: WHEEL_HEIGHT,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
    position: 'relative',
  },
  wheelHighlightBand: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: WHEEL_ITEM_HEIGHT,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: Radii.md,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelItemText: {
    ...Typography.numeric,
    fontSize: 18,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  wheelItemTextActive: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
  },
  timeColon: {
    ...Typography.numeric,
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 18,
  },
});
