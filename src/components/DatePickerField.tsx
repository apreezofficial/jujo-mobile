import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { Sheet } from '../features/onboarding/ui';
import { colors } from '../theme';

function toIsoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(raw: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDisplay(raw: string) {
  const parsed = parseIsoDate(raw);
  if (!parsed) return '';
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function DatePickerField({
  value,
  onChange,
  title = 'Select date',
  placeholder = 'Select date',
  showQuickOffsets = true,
}: {
  value: string;
  onChange: (iso: string) => void;
  title?: string;
  placeholder?: string;
  showQuickOffsets?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>(() => {
    const parsed = parseIsoDate(value) ?? new Date();
    return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
  });

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const lead = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from(
      { length: Math.ceil((lead + daysInMonth) / 7) * 7 },
      (_, i) => {
        const day = i - lead + 1;
        return day >= 1 && day <= daysInMonth ? day : null;
      },
    );
  }, [cursor]);

  const todayIso = toIsoDate(new Date());
  const selectedIso = value.trim();

  function pickDate(d: Date) {
    onChange(toIsoDate(d));
    setOpen(false);
  }

  function shiftMonth(delta: number) {
    setCursor(
      prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1),
    );
  }

  function shiftYear(delta: number) {
    setCursor(
      prev => new Date(prev.getFullYear() + delta, prev.getMonth(), 1),
    );
  }

  const quick = [
    { label: 'Today', days: 0 },
    { label: 'Tomorrow', days: 1 },
    { label: '+7 days', days: 7 },
    { label: '+14 days', days: 14 },
    { label: '+30 days', days: 30 },
  ];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={() => {
          const base = parseIsoDate(value) ?? new Date();
          setCursor(new Date(base.getFullYear(), base.getMonth(), 1));
          setOpen(true);
        }}
        style={s.trigger}
      >
        <Text
          style={value ? s.triggerText : s.placeholder}
          numberOfLines={1}
        >
          {formatDisplay(value) || placeholder}
        </Text>
        <Icon name="down" size={16} color={colors.forest} />
      </Pressable>

      <Sheet title={title} visible={open} onClose={() => setOpen(false)}>
        {showQuickOffsets && (
          <View style={s.quickRow}>
            {quick.map(item => (
              <Pressable
                key={item.label}
                style={s.quickChip}
                onPress={() => {
                  const next = new Date();
                  next.setDate(next.getDate() + item.days);
                  pickDate(next);
                }}
              >
                <Text style={s.quickText}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={s.navRow}>
          <Pressable
            accessibilityLabel="Previous year"
            style={s.navBtn}
            onPress={() => shiftYear(-1)}
          >
            <Text style={s.navBtnText}>«</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Previous month"
            style={s.navBtn}
            onPress={() => shiftMonth(-1)}
          >
            <Text style={s.navBtnText}>‹</Text>
          </Pressable>
          <Text style={s.monthLabel}>
            {cursor.toLocaleString('en-GB', { month: 'long', year: 'numeric' })}
          </Text>
          <Pressable
            accessibilityLabel="Next month"
            style={s.navBtn}
            onPress={() => shiftMonth(1)}
          >
            <Text style={s.navBtnText}>›</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Next year"
            style={s.navBtn}
            onPress={() => shiftYear(1)}
          >
            <Text style={s.navBtnText}>»</Text>
          </Pressable>
        </View>

        <View style={s.grid}>
          {WEEKDAYS.map(w => (
            <View key={w} style={s.cell}>
              <Text style={s.weekHead}>{w}</Text>
            </View>
          ))}
          {cells.map((day, idx) => {
            if (!day) return <View key={`e-${idx}`} style={s.cell} />;
            const cellDate = new Date(
              cursor.getFullYear(),
              cursor.getMonth(),
              day,
            );
            const iso = toIsoDate(cellDate);
            const isSelected = iso === selectedIso;
            const isToday = iso === todayIso;
            return (
              <Pressable
                key={iso}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => pickDate(cellDate)}
                style={s.cell}
              >
                <View
                  style={[
                    s.dayPill,
                    isToday && s.dayToday,
                    isSelected && s.daySelected,
                  ]}
                >
                  <Text
                    style={[
                      s.dayText,
                      isToday && s.dayTodayText,
                      isSelected && s.daySelectedText,
                    ]}
                  >
                    {day}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

const s = StyleSheet.create({
  trigger: {
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
    fontWeight: '500',
  },
  placeholder: {
    flex: 1,
    fontSize: 14,
    color: colors.muted,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D6E4D9',
    backgroundColor: '#F3F8F4',
  },
  quickText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.forest,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginVertical: 4,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  navBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.forest,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: colors.forest,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.285%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  weekHead: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
  },
  dayPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayToday: {
    backgroundColor: '#E8F5EB',
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 13.5,
    color: colors.ink,
    fontWeight: '500',
  },
  dayTodayText: {
    color: colors.primary,
    fontWeight: '700',
  },
  daySelectedText: {
    color: colors.white,
    fontWeight: '700',
  },
});
