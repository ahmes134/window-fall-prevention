import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Fragment, useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  Button,
  Card,
  Divider,
  Row,
  Screen,
  SectionLabel,
  Toggle,
  Txt,
  type IconName,
} from '@/components/ui';
import type { Settings } from '@/data/types';
import { formatHour } from '@/format';
import { useGuardian } from '@/state/GuardianProvider';
import { colors, fonts } from '@/theme';

const alwaysOn = [
  'A child is near a window',
  'The blind lowers',
  'The blind is blocked',
  'A sensor or motor fails',
];

export default function SettingsScreen() {
  const { state, dispatch } = useGuardian();
  const { settings, guardians, windows } = state;
  const [adding, setAdding] = useState(false);
  const [editingHours, setEditingHours] = useState(false);

  const demoWindow = windows[0];
  const faultWindow = windows[1] ?? demoWindow;
  const motorFault = faultWindow.sensors.motor === 'fault';
  const change = (patch: Partial<Settings>) => dispatch({ type: 'SET_SETTINGS', patch });
  const simulateChild = (obstructed: boolean) =>
    dispatch({ type: 'SIMULATE_CHILD', windowId: demoWindow.id, obstructed, now: Date.now() });

  return (
    <Screen>
      <Txt size={22} weight="bold" accessibilityRole="header">
        Settings
      </Txt>

      <SectionLabel>ALERTS GO TO</SectionLabel>
      <Card>
        {guardians.map((g) => (
          <Fragment key={g.id}>
            <Row
              title={g.isMe ? `${g.name} (you)` : g.name}
              detail={`${g.role} · ${g.phone}`}
              right={
                g.isMe ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${g.name}`}
                    onPress={() => dispatch({ type: 'REMOVE_GUARDIAN', id: g.id })}
                    style={styles.iconButton}>
                    <Ionicons name="close" size={20} color={colors.muted} />
                  </Pressable>
                )
              }
            />
            <Divider />
          </Fragment>
        ))}
        {adding ? (
          <AddGuardian
            onCancel={() => setAdding(false)}
            onAdd={(guardian) => {
              dispatch({ type: 'ADD_GUARDIAN', guardian });
              setAdding(false);
            }}
          />
        ) : (
          <Row title="Add guardian" icon="add" onPress={() => setAdding(true)} />
        )}
      </Card>

      <SectionLabel>NOTIFY ME WHEN</SectionLabel>
      <Card>
        {alwaysOn.map((label) => (
          <Fragment key={label}>
            <Row
              title={label}
              right={
                <View style={styles.locked}>
                  <Ionicons name="lock-closed" size={13} color={colors.muted} />
                  <Txt size={13} color={colors.muted}>
                    Always on
                  </Txt>
                </View>
              }
            />
            <Divider />
          </Fragment>
        ))}
        <Row
          title="A window opens"
          right={
            <Toggle
              label="A window opens"
              value={settings.notifyWindowOpens}
              onChange={(v) => change({ notifyWindowOpens: v })}
            />
          }
        />
        <Divider />
        <Row
          title="Daily summary"
          right={
            <Toggle
              label="Daily summary"
              value={settings.dailySummary}
              onChange={(v) => change({ dailySummary: v })}
            />
          }
        />
      </Card>

      <SectionLabel>IF NO ONE RESPONDS</SectionLabel>
      <Card>
        <Row
          title="Alert everyone again after 60 s"
          detail="Critical alerts only"
          right={
            <Toggle
              label="Alert everyone again after 60 seconds"
              value={settings.alertAgain}
              onChange={(v) => change({ alertAgain: v })}
            />
          }
        />
        <Divider />
        <Row
          title="Quiet hours"
          detail={
            settings.quietHours
              ? `${formatHour(settings.quietStart)}–${formatHour(settings.quietEnd)} · critical still sounds`
              : 'Off'
          }
          right={
            <Button
              label={editingHours ? 'Done' : 'Edit'}
              variant="outline"
              style={{ height: 44 }}
              onPress={() => setEditingHours(!editingHours)}
            />
          }
        />
        {editingHours && (
          <>
            <Row
              title="Use quiet hours"
              right={
                <Toggle
                  label="Use quiet hours"
                  value={settings.quietHours}
                  onChange={(v) => change({ quietHours: v })}
                />
              }
            />
            <HourStepper
              label="From"
              hour={settings.quietStart}
              onChange={(h) => change({ quietStart: h })}
            />
            <HourStepper
              label="Until"
              hour={settings.quietEnd}
              onChange={(h) => change({ quietEnd: h })}
            />
          </>
        )}
      </Card>

      <SectionLabel>DEMO CONTROLS (MOCK DATA)</SectionLabel>
      <Card>
        <Row
          icon="body"
          title={`Child near ${demoWindow.name} window`}
          detail="The blind lowers and locks"
          onPress={() => simulateChild(false)}
        />
        <Divider />
        <Row
          icon="hand-left"
          title="Child near, blind blocked"
          detail="The blind stops part of the way down"
          onPress={() => simulateChild(true)}
        />
        <Divider />
        <Row
          icon="construct"
          title={motorFault ? `Fix ${faultWindow.name} motor` : `${faultWindow.name} motor fault`}
          detail={motorFault ? 'Clears the fault' : 'Shows the fault banner on Home'}
          onPress={() =>
            dispatch({
              type: motorFault ? 'FIX_MOTOR_FAULT' : 'SIMULATE_MOTOR_FAULT',
              windowId: faultWindow.id,
              now: Date.now(),
            })
          }
        />
        <Divider />
        <Row
          icon="phone-portrait"
          title="Lock screen notifications"
          detail="Preview of the push alerts"
          onPress={() => router.navigate('/lock-screen')}
        />
      </Card>
    </Screen>
  );
}

function AddGuardian(props: {
  onCancel: () => void;
  onAdd: (g: { name: string; role: string; phone: string }) => void;
}) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const ready = name.trim().length > 0 && phone.replace(/\D/g, '').length >= 3;
  return (
    <View style={{ gap: 10 }}>
      <Field placeholder="Name" value={name} onChangeText={setName} />
      <Field placeholder="Role (for example, Grandparent)" value={role} onChangeText={setRole} />
      <Field placeholder="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Cancel" variant="outline" style={{ flex: 1 }} onPress={props.onCancel} />
        <Button
          label="Add"
          style={{ flex: 1 }}
          disabled={!ready}
          onPress={() =>
            props.onAdd({ name: name.trim(), role: role.trim() || 'Guardian', phone: phone.trim() })
          }
        />
      </View>
    </View>
  );
}

function Field(props: ComponentProps<typeof TextInput>) {
  return (
    <TextInput
      {...props}
      accessibilityLabel={props.placeholder}
      placeholderTextColor={colors.muted}
      style={styles.field}
    />
  );
}

function HourStepper(props: { label: string; hour: number; onChange: (hour: number) => void }) {
  const step = (name: IconName, by: number, label: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.label} ${label}`}
      onPress={() => props.onChange((props.hour + by + 24) % 24)}
      style={styles.iconButton}>
      <Ionicons name={name} size={26} color={colors.primary} />
    </Pressable>
  );
  return (
    <Row
      title={props.label}
      right={
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {step('remove-circle-outline', -1, 'one hour earlier')}
          <Txt weight="semibold" style={{ width: 52, textAlign: 'center' }}>
            {formatHour(props.hour)}
          </Txt>
          {step('add-circle-outline', 1, 'one hour later')}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  field: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: 14,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
  },
});
