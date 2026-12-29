import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, Divider, Screen, SectionLabel, Txt } from '@/components/ui';
import type { GuardianEvent, Level } from '@/data/types';
import { dayLabel, formatDuration, formatTime } from '@/format';
import { useGuardian } from '@/state/GuardianProvider';
import { colors, levelColor } from '@/theme';

const filters: { label: string; level: Level | null }[] = [
  { label: 'All', level: null },
  { label: 'Critical', level: 'critical' },
  { label: 'Warning', level: 'warning' },
  { label: 'Fault', level: 'fault' },
];

const statusSuffix = { logged: '', open: ' · OPEN', acknowledged: ' · ANSWERED', fixed: ' · FIXED' };

const detailOf = (e: GuardianEvent) =>
  e.acknowledgedBy && e.acknowledgedAt
    ? `${e.acknowledgedBy} responded in ${formatDuration(e.acknowledgedAt - e.time)}.`
    : e.detail;

export default function ActivityScreen() {
  const { state } = useGuardian();
  const [filter, setFilter] = useState<Level | null>(null);
  const now = Date.now();

  const days = new Map<string, GuardianEvent[]>();
  for (const e of state.events) {
    if (filter && e.level !== filter) continue;
    const label = dayLabel(e.time, now);
    days.set(label, [...(days.get(label) ?? []), e]);
  }

  return (
    <Screen>
      <Txt size={22} weight="bold" accessibilityRole="header">
        Activity
      </Txt>
      <View style={styles.chips}>
        {filters.map((f) => {
          const active = f.level === filter;
          return (
            <Pressable
              key={f.label}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(f.level)}
              style={[styles.chip, active && styles.chipActive]}>
              <Txt size={13} weight="semibold" color={active ? colors.white : colors.muted}>
                {f.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {days.size === 0 && <Txt color={colors.muted}>No alerts of this kind yet.</Txt>}

      {[...days].map(([label, events]) => (
        <Fragment key={label}>
          <SectionLabel>{label}</SectionLabel>
          <Card>
            {events.map((e, i) => (
              <Fragment key={e.id}>
                {i > 0 && <Divider />}
                <EventRow event={e} />
              </Fragment>
            ))}
          </Card>
        </Fragment>
      ))}
    </Screen>
  );
}

function EventRow({ event }: { event: GuardianEvent }) {
  const color = levelColor[event.level];
  const opens = event.status === 'open' && !!event.incident;
  return (
    <Pressable
      accessibilityRole={opens ? 'button' : undefined}
      disabled={!opens}
      onPress={() => router.navigate({ pathname: '/critical', params: { id: event.id } })}
      style={styles.event}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <View style={styles.between}>
          <Txt size={12} weight="bold" color={color}>
            {event.level.toUpperCase() + statusSuffix[event.status]}
          </Txt>
          <Txt size={12} color={colors.muted}>
            {formatTime(event.time)}
          </Txt>
        </View>
        <Txt weight="semibold">{event.title}</Txt>
        <Txt size={13} color={colors.muted}>
          {detailOf(event)}
        </Txt>
      </View>
      {opens && <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.primary },
  event: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  dot: { width: 10, height: 10, borderRadius: 5, alignSelf: 'flex-start', marginTop: 4 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
});
