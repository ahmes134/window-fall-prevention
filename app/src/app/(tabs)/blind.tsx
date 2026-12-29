import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  BackHeader,
  Button,
  Card,
  Divider,
  HoldButton,
  Row,
  Screen,
  Toggle,
  Txt,
} from '@/components/ui';
import { WindowIllustration } from '@/components/WindowIllustration';
import { formatDuration } from '@/format';
import { useGuardian, useNow } from '@/state/GuardianProvider';
import { isPaused, lowerBlockedReason, raiseBlockedReason } from '@/state/reducer';
import { colors } from '@/theme';

export default function BlindScreen() {
  const { state, dispatch } = useGuardian();
  const params = useLocalSearchParams<{ window?: string }>();
  const [selected, setSelected] = useState(params.window ?? state.windows[0].id);
  const w = state.windows.find((x) => x.id === selected) ?? state.windows[0];

  useEffect(() => {
    if (params.window) setSelected(params.window);
  }, [params.window]);

  const paused = isPaused(w);
  const now = useNow(paused);
  const childNear = w.childZone === 'detected';
  const notice = raiseBlockedReason(w);
  const percent = Math.round(w.blindPercent);
  const position = percent === 0 ? 'Fully up' : percent === 100 ? 'Fully down' : `${percent}% lowered`;
  const at = () => ({ windowId: w.id, now: Date.now() });

  const select = (id: string) => {
    setSelected(id);
    router.setParams({ window: id });
  };

  return (
    <Screen>
      <BackHeader title="Blind" onBack={() => router.navigate('/')} />

      <View style={styles.segments}>
        {state.windows.map((x) => {
          const active = x.id === w.id;
          return (
            <Pressable
              key={x.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => select(x.id)}
              style={[styles.segment, active && styles.segmentActive]}>
              <Txt weight="semibold" color={active ? colors.primary : colors.muted}>
                {x.name}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <WindowIllustration blindPercent={w.blindPercent} windowOpen={w.windowOpen} height={220} />
        <View style={styles.between}>
          <Txt size={18} weight="semibold">
            {position}
          </Txt>
          <Txt weight="medium" color={w.path === 'clear' ? colors.ok : colors.critical}>
            {w.path === 'clear' ? 'Path clear' : 'Something in the way'}
          </Txt>
        </View>
        <View style={styles.buttons}>
          <Button
            label="Lower"
            icon="arrow-down"
            style={{ flex: 1 }}
            disabled={!!lowerBlockedReason(w) || w.target === 100}
            onPress={() => dispatch({ type: 'LOWER', ...at() })}
          />
          <Button
            label="Raise"
            icon="arrow-up"
            variant="outline"
            style={{ flex: 1 }}
            disabled={!!notice || w.target === 0}
            onPress={() => dispatch({ type: 'RAISE', ...at() })}
          />
        </View>
        {notice && (
          <Txt size={13} color={childNear ? colors.critical : colors.fault}>
            {notice}
          </Txt>
        )}
      </Card>

      <Card>
        <Row
          title="Automatic protection"
          detail="Lowers the blind when a child is near"
          right={
            <Toggle
              label="Automatic protection"
              value={w.autoProtection}
              disabled={childNear && w.autoProtection}
              onChange={(on) => dispatch({ type: 'SET_AUTO', on, ...at() })}
            />
          }
        />
        <Divider />
        <Row
          title={paused ? 'Protection is paused' : 'Pause for 15 min'}
          detail={
            paused
              ? `Resumes in ${formatDuration(w.pausedUntil! - now)}`
              : 'For supervised time. All guardians are told.'
          }
          right={
            <Button
              label={paused ? 'Resume' : 'Pause'}
              variant="outline"
              style={{ height: 44 }}
              disabled={!paused && (!w.autoProtection || childNear)}
              onPress={() =>
                dispatch(
                  paused ? { type: 'RESUME', ...at() } : { type: 'PAUSE', minutes: 15, ...at() },
                )
              }
            />
          }
        />
      </Card>

      <Card style={{ borderWidth: 1.5, borderColor: colors.critical }}>
        <Txt size={17} weight="semibold" color={colors.critical}>
          Emergency release
        </Txt>
        <Txt size={14} color={colors.muted}>
          Unlocks and raises the blind right away, and turns automatic protection off. No connection?
          Pull the red tab on the blind's bottom bar.
        </Txt>
        <HoldButton
          label="Hold 3 s to release"
          onComplete={() => dispatch({ type: 'EMERGENCY_RELEASE', ...at() })}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', backgroundColor: colors.divider, borderRadius: 14, padding: 4 },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: colors.card },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  buttons: { flexDirection: 'row', gap: 12 },
});
