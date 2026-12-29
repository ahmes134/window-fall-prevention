import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Rect } from 'react-native-svg';

import { colors } from '@/theme';
import { Txt } from './ui';

/** Drawn stand-in for the camera. The real view will stream on the home network only. */
export function CameraPanel({ childDetected }: { childDetected: boolean }) {
  return (
    <View style={styles.panel}>
      <Svg width="100%" height="100%" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice">
        <Rect width={320} height={170} fill="#33434F" />
        <Rect y={128} width={320} height={42} fill="#283640" />
        <Rect x={176} y={18} width={110} height={92} fill="#6E8FA3" stroke="#A9BECB" strokeWidth={5} />
        {childDetected && (
          <>
            <Ellipse cx={150} cy={122} rx={16} ry={24} fill="#8FD3F4" />
            <Circle cx={150} cy={86} r={13} fill="#D9B08C" />
            <Rect
              x={122}
              y={64}
              width={56}
              height={88}
              fill="none"
              stroke="#F26D5B"
              strokeWidth={2.5}
              strokeDasharray="7 4"
            />
          </>
        )}
      </Svg>
      <View style={styles.badge}>
        <View style={styles.dot} />
        <Txt size={11} weight="bold" color={colors.white}>
          LIVE
        </Txt>
      </View>
      <Txt size={11} color="#DCE7ED" style={styles.caption}>
        Sample picture · home network only
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { height: 170, borderRadius: 14, overflow: 'hidden', backgroundColor: '#33434F' },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.blindBar },
  caption: { position: 'absolute', bottom: 8, left: 12 },
});
