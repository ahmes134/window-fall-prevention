import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CameraPanel } from '@/components/CameraPanel';
import { Button, Card, Row, Txt } from '@/components/ui';
import type { BlindOutcome, GuardianEvent, Settings } from '@/data/types';
import { formatDuration, formatTime } from '@/format';
import { useGuardian, useNow } from '@/state/GuardianProvider';
import { ALERT_AGAIN_MS, REPEAT_MS } from '@/state/reducer';
import { colors } from '@/theme';

interface Step {
  title: string;
  detail: string;
  state: 'done' | 'active' | 'failed' | 'waiting';
  at?: number;
}

const summary: Record<BlindOutcome, string> = {
  locked: 'The blind is closed. Please go to the room.',
  lowering: 'The blind is closing. Please go to the room.',
  blocked: 'The blind is blocked and not closed. Go to the room now.',
  not_lowered: 'The blind is not closed. Go to the room now.',
  released: 'The blind was released and is not closed. Go to the room now.',
};

function blindStep({ incident }: GuardianEvent): Step {
  const { outcome, reason, loweredAt } = incident!;
  switch (outcome) {
    case 'locked':
      return { title: 'Blind lowered', detail: 'Path was clear', state: 'done', at: loweredAt };
    case 'lowering':
      return { title: 'Lowering the blind', detail: 'Path is clear so far', state: 'active' };
    case 'blocked':
      return { title: 'Blind blocked', detail: 'Something is in the way', state: 'failed' };
    case 'released':
      return { title: 'Blind released', detail: 'Emergency release was used', state: 'failed' };
    case 'not_lowered':
      return { title: 'Blind not lowered', detail: reason ?? 'Unknown reason', state: 'failed' };
  }
}

function responseStep(e: GuardianEvent, settings: Settings, now: number): Step {
  if (e.acknowledgedAt) {
    return {
      title: `${e.acknowledgedBy} is on it`,
      detail: `Responded in ${formatDuration(e.acknowledgedAt - e.time)}`,
      state: 'done',
      at: e.acknowledgedAt,
    };
  }
  const elapsed = Math.max(0, now - e.time);
  const repeatIn = Math.ceil((REPEAT_MS - (elapsed % REPEAT_MS)) / 1000);
  if (e.incident!.escalatedAt) {
    return {
      title: 'No one has responded',
      detail: `All guardians alerted again. Repeats in ${repeatIn} s`,
      state: 'failed',
    };
  }
  return {
    title: 'Waiting for a guardian',
    detail: settings.alertAgain
      ? `Alerts everyone again in ${Math.max(0, Math.ceil((ALERT_AGAIN_MS - elapsed) / 1000))} s`
      : `Repeats in ${repeatIn} s`,
    state: 'active',
  };
}

function stepsFor(e: GuardianEvent, settings: Settings, now: number): Step[] {
  const locked = e.incident!.outcome === 'locked';
  return [
    { title: 'Child detected', detail: 'Camera and distance sensor agree', state: 'done', at: e.time },
    blindStep(e),
    {
      title: 'Blind closed and locked',
      detail: locked ? 'Position sensor confirmed' : 'Not confirmed',
      state: locked ? 'done' : 'waiting',
      at: locked ? e.incident!.lockedAt : undefined,
    },
    responseStep(e, settings, now),
  ];
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function CriticalScreen() {
  const { state, dispatch } = useGuardian();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const [choosing, setChoosing] = useState(false);
  const event = state.events.find((e) => e.id === id && e.incident);
  const now = useNow(event?.status === 'open');

  if (!event) return <Redirect href="/" />;

  const window = state.windows.find((w) => w.id === event.windowId)!;
  const others = state.guardians.filter((g) => !g.isMe);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerTop}>
          <Txt size={13} weight="bold" color={colors.white}>
            CRITICAL · {formatTime(event.time, true)}
          </Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            style={styles.close}>
            <Ionicons name="close" size={24} color={colors.white} />
          </Pressable>
        </View>
        <Txt size={24} weight="bold" color={colors.white} accessibilityRole="header">
          {event.title}
        </Txt>
        <Txt color={colors.white}>{summary[event.incident!.outcome]}</Txt>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, gap: 16 }}>
        {choosing && (
          <Card>
            <Txt weight="semibold">Who do you want to call?</Txt>
            {others.map((g) => (
              <Row
                key={g.id}
                icon="call"
                title={g.name}
                detail={`${g.role} · ${g.phone}`}
                onPress={() => {
                  Linking.openURL(`tel:${g.phone.replace(/[^\d+]/g, '')}`).catch(() => {});
                }}
              />
            ))}
          </Card>
        )}
        <CameraPanel childDetected={window.childZone === 'detected'} />
        <Card>
          {stepsFor(event, state.settings, now).map((s, i) => (
            <StepRow key={i} step={s} start={event.time} />
          ))}
        </Card>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {event.status === 'open' ? (
          <Button
            label="I'm on it"
            icon="checkmark"
            onPress={() => dispatch({ type: 'ACK', eventId: event.id, now: Date.now() })}
          />
        ) : (
          <Button label="Done" onPress={close} />
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {others.length > 0 && (
            <Button
              label={choosing ? 'Hide contacts' : 'Call guardian'}
              variant="outline"
              style={{ flex: 1 }}
              onPress={() => setChoosing(!choosing)}
            />
          )}
          <Button
            label="Raise blind"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => router.navigate({ pathname: '/blind', params: { window: window.id } })}
          />
        </View>
      </View>
    </View>
  );
}

const stepIcon = {
  done: { name: 'checkmark-circle', color: colors.ok, text: colors.text },
  active: { name: 'ellipsis-horizontal-circle', color: colors.primary, text: colors.text },
  failed: { name: 'alert-circle', color: colors.critical, text: colors.critical },
  waiting: { name: 'ellipse-outline', color: colors.muted, text: colors.muted },
} as const;

function StepRow({ step, start }: { step: Step; start: number }) {
  const look = stepIcon[step.state];
  return (
    <View style={styles.step}>
      <Ionicons name={look.name} size={24} color={look.color} />
      <View style={{ flex: 1 }}>
        <Txt weight="semibold" color={look.text}>
          {step.title}
        </Txt>
        <Txt size={13} color={colors.muted}>
          {step.detail}
        </Txt>
      </View>
      {step.at !== undefined && (
        <Txt size={13} color={colors.muted}>
          {((step.at - start) / 1000).toFixed(1)} s
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.critical, paddingHorizontal: 20, paddingBottom: 20, gap: 4 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 10,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
