import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BearIcon } from '@/components/BearIcon';
import { Button, Card, Pill, Row, Screen, Txt } from '@/components/ui';
import { WindowIllustration } from '@/components/WindowIllustration';
import type { SensorName, WindowState } from '@/data/types';
import { blindLabel } from '@/format';
import { useGuardian } from '@/state/GuardianProvider';
import { isPaused, lowerBlockedReason } from '@/state/reducer';
import { colors, radius } from '@/theme';

const sensorNames: Record<SensorName, string> = {
  camera: 'Camera',
  distance: 'Distance',
  motor: 'Motor',
  uart: 'Link',
};

const faultySensor = (w: WindowState) =>
  (Object.keys(sensorNames) as SensorName[]).find((k) => w.sensors[k] === 'fault');
const unprotected = (w: WindowState) => !w.autoProtection || isPaused(w);

/** Lower means more urgent. Decides which window gets the large card. */
const urgency = (w: WindowState) => (w.childZone === 'detected' ? 0 : w.windowOpen ? 1 : 2);

export default function HomeScreen() {
  const { state, dispatch } = useGuardian();
  const { windows, events } = state;
  const openAlert = events.find((e) => e.status === 'open' && e.incident);
  const faults = events.filter((e) => e.status === 'open' && e.level === 'fault');
  const offWindows = windows.filter(unprotected);
  const [main, ...others] = [...windows].sort((a, b) => urgency(a) - urgency(b));

  const childNear = windows.some((w) => w.childZone === 'detected');
  const headline = openAlert || childNear
    ? { title: 'Child near window', color: colors.critical }
    : faults.length > 0
      ? { title: 'Needs attention', color: colors.fault }
      : offWindows.length > 0
        ? { title: 'Protection is off', color: colors.warning }
        : { title: 'All clear', color: colors.text };
  const subtitle =
    offWindows.length > 0
      ? `Automatic protection off · ${offWindows.map((w) => w.name).join(', ')}`
      : `Automatic protection on · ${windows.length} windows`;

  const blocked = lowerBlockedReason(main);
  const fault = faultySensor(main);

  return (
    <Screen>
      <View style={styles.header}>
        <BearIcon />
        <Txt size={17} weight="semibold" style={{ flex: 1 }}>
          Window Guardian
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open activity"
          onPress={() => router.navigate('/activity')}
          style={styles.bell}>
          <Ionicons name="notifications-outline" size={22} color={colors.text} />
          {(openAlert || faults.length > 0) && <View style={styles.bellDot} />}
        </Pressable>
      </View>

      <View>
        <Txt size={30} weight="bold" color={headline.color} accessibilityRole="header">
          {headline.title}
        </Txt>
        <Txt color={colors.muted}>{subtitle}</Txt>
      </View>

      {openAlert && (
        <Banner
          color={colors.critical}
          title={openAlert.title}
          detail="No one has responded yet. Tap to open."
          onPress={() => router.navigate({ pathname: '/critical', params: { id: openAlert.id } })}
        />
      )}
      {faults.map((f) => (
        <Banner key={f.id} color={colors.fault} title={f.title} detail={f.detail} />
      ))}

      <Card>
        <View style={styles.between}>
          <Txt size={18} weight="semibold">
            {main.name}
          </Txt>
          <Pill
            label={main.windowOpen ? 'Window open' : 'Window closed'}
            color={main.windowOpen ? colors.warning : colors.ok}
          />
        </View>
        <WindowIllustration blindPercent={main.blindPercent} windowOpen={main.windowOpen} />
        <View style={styles.stats}>
          <Stat label="Blind" value={blindLabel(main.blindPercent)} />
          <Stat
            label="Child zone"
            value={main.childZone === 'clear' ? 'Clear' : 'Detected'}
            color={main.childZone === 'clear' ? colors.ok : colors.critical}
          />
          <Stat
            label="Sensors"
            value={fault ? `${sensorNames[fault]} fault` : 'All OK'}
            color={fault ? colors.fault : colors.ok}
          />
        </View>
      </Card>

      {others.map((w) => (
        <Card key={w.id} style={{ paddingVertical: 10 }}>
          <Row
            title={w.name}
            detail={`Window ${w.windowOpen ? 'open' : 'closed'} · blind ${blindLabel(w.blindPercent).toLowerCase()}`}
            right={<Ionicons name="chevron-forward" size={18} color={colors.muted} />}
            onPress={() => router.navigate({ pathname: '/blind', params: { window: w.id } })}
          />
        </Card>
      ))}

      <Button
        label={
          main.blindPercent === 100
            ? `${main.name} blind is down`
            : main.target === 100
              ? `Lowering ${main.name} blind…`
              : 'Lower blind now'
        }
        disabled={!!blocked || main.target === 100}
        onPress={() => dispatch({ type: 'LOWER', windowId: main.id, now: Date.now() })}
      />
      {blocked && (
        <Txt size={13} color={colors.muted} style={{ textAlign: 'center', marginTop: -6 }}>
          {blocked}
        </Txt>
      )}
    </Screen>
  );
}

function Stat({ label, value, color = colors.text }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt size={12} color={colors.muted}>
        {label}
      </Txt>
      <Txt weight="semibold" color={color}>
        {value}
      </Txt>
    </View>
  );
}

function Banner(props: { color: string; title: string; detail: string; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole={props.onPress ? 'button' : 'alert'}
      disabled={!props.onPress}
      onPress={props.onPress}
      style={[styles.banner, { backgroundColor: props.color }]}>
      <Ionicons name="alert-circle" size={22} color={colors.white} />
      <View style={{ flex: 1 }}>
        <Txt weight="semibold" color={colors.white}>
          {props.title}
        </Txt>
        <Txt size={13} color={colors.white}>
          {props.detail}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.critical,
  },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stats: { flexDirection: 'row', gap: 8 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.button,
  },
});
