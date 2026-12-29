import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { GuardianProvider, useGuardian } from '@/state/GuardianProvider';
import { colors } from '@/theme';

/** Opens the full-screen alert whenever a new critical alert starts. */
function CriticalAlertOpener() {
  const { state } = useGuardian();
  const shown = useRef<string | null>(null);
  const openId = state.events.find((e) => e.status === 'open' && e.incident)?.id;

  useEffect(() => {
    if (!openId || shown.current === openId) return;
    shown.current = openId;
    router.navigate({ pathname: '/critical', params: { id: openId } });
  }, [openId]);
  return null;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  if (!loaded && !error) return null;

  return (
    <GuardianProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: colors.divider }}>
        {/* Keeps phone proportions when previewing in a desktop browser. */}
        <View style={{ flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="critical" options={{ gestureEnabled: false }} />
            <Stack.Screen name="lock-screen" />
          </Stack>
        </View>
      </View>
      <CriticalAlertOpener />
    </GuardianProvider>
  );
}
