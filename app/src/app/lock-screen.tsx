import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BearIcon } from '@/components/BearIcon';
import { Txt } from '@/components/ui';
import type { Level } from '@/data/types';
import { formatTime } from '@/format';
import { useGuardian, useNow } from '@/state/GuardianProvider';
import { colors, levelColor } from '@/theme';

const samples: { level: Level; title: string; body: string; actions?: boolean }[] = [
  {
    level: 'critical',
    title: 'Child near Nursery window',
    body: 'Lowering the blind now.',
    actions: true,
  },
  { level: 'critical', title: 'Blind closed and locked', body: 'Nursery · position confirmed.' },
  { level: 'warning', title: 'Nursery window opened', body: 'Blind is up and ready.' },
  {
    level: 'fault',
    title: 'Blind motor not responding',
    body: "Living room · the blind can't lower on its own.",
  },
];

/** Picture of the phone's lock screen. Real push notifications come in a later phase. */
export default function LockScreenPreview() {
  const { state, dispatch } = useGuardian();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [responded, setResponded] = useState(false);
  const openAlert = state.events.find((e) => e.status === 'open' && e.incident);

  const viewCamera = () => {
    if (openAlert) {
      router.navigate({ pathname: '/critical', params: { id: openAlert.id } });
    } else {
      // Starting an alert opens the critical screen by itself.
      dispatch({ type: 'SIMULATE_CHILD', windowId: 'nursery', obstructed: false, now: Date.now() });
    }
  };

  const respond = () => {
    setResponded(true);
    if (openAlert) dispatch({ type: 'ACK', eventId: openAlert.id, now: Date.now() });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#1D3A4D' }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: insets.bottom + 14,
        paddingHorizontal: 14,
        gap: 10,
      }}>
      <StatusBar style="light" />
      <Pressable
        accessibilityRole="button"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={styles.back}>
        <Ionicons name="chevron-back" size={20} color={colors.white} />
        <Txt size={14} color={colors.white}>
          Close preview
        </Txt>
      </Pressable>
      <View style={styles.clock}>
        <Txt size={16} weight="medium" color={colors.white}>
          {new Date(now).toLocaleDateString(undefined, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </Txt>
        <Txt size={64} weight="semibold" color={colors.white}>
          {formatTime(now)}
        </Txt>
      </View>

      {samples.map((n) => (
        <View key={n.title} style={styles.notification}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <BearIcon size={38} />
            <View style={{ flex: 1 }}>
              <Txt size={12} weight="bold" color={levelColor[n.level]}>
                {n.level.toUpperCase()}
              </Txt>
              <Txt weight="semibold">{n.title}</Txt>
              <Txt size={14} color={colors.muted}>
                {n.body}
              </Txt>
            </View>
          </View>
          {n.actions &&
            (responded ? (
              <Txt size={14} weight="semibold" color={colors.ok}>
                ✓ You're on it. Other guardians are told.
              </Txt>
            ) : (
              <View style={styles.actions}>
                <Action label="I'm on it" onPress={respond} />
                <Action label="View camera" onPress={viewCamera} />
              </View>
            ))}
        </View>
      ))}
    </ScrollView>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Txt size={14} weight="semibold" color={colors.primary}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, alignSelf: 'flex-start' },
  clock: { alignItems: 'center', marginBottom: 20 },
  notification: { backgroundColor: '#F4F8FA', borderRadius: 18, padding: 14, gap: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: colors.lightSky,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
