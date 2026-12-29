import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

interface Props {
  blindPercent: number;
  windowOpen: boolean;
  height?: number;
}

const PADDING = 16;
const FRAME = 6;
const STRIPE = 10;
const BAR = 8;

/** Window drawing from the handoff: the zebra blind follows blindPercent. */
export function WindowIllustration({ blindPercent, windowOpen, height = 180 }: Props) {
  const inner = height - PADDING * 2 - FRAME * 2;
  const drop = ((inner - BAR) * blindPercent) / 100;
  const stripes = Math.ceil(inner / STRIPE);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Window ${windowOpen ? 'open' : 'closed'}, blind ${Math.round(blindPercent)}% lowered`}
      style={[styles.wall, { height }]}>
      <View style={[styles.frame, windowOpen && { backgroundColor: '#B5E2F8' }]}>
        {/* An open window shows as a sash slid to the left, leaving a gap. */}
        <View style={[styles.sash, { width: windowOpen ? '46%' : '100%' }]}>
          {!windowOpen && <View style={styles.paneVertical} />}
          <View style={styles.paneHorizontal} />
        </View>
        <View style={[styles.blind, { height: drop }]}>
          {Array.from({ length: stripes }, (_, i) => (
            <View
              key={i}
              style={{
                height: STRIPE,
                backgroundColor: i % 2 === 0 ? colors.stripe : 'rgba(255,255,255,0.6)',
              }}
            />
          ))}
        </View>
        <View style={[styles.bar, { top: drop }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wall: { backgroundColor: colors.sky, borderRadius: 14, padding: PADDING, alignItems: 'center' },
  frame: {
    flex: 1,
    width: '72%',
    borderWidth: FRAME,
    borderColor: colors.white,
    borderRadius: 6,
    backgroundColor: colors.lightSky,
    overflow: 'hidden',
  },
  sash: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.lightSky,
    borderRightWidth: 4,
    borderColor: colors.white,
  },
  paneVertical: {
    position: 'absolute',
    left: '50%',
    marginLeft: -2,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: colors.white,
  },
  paneHorizontal: {
    position: 'absolute',
    top: '50%',
    marginTop: -2,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: colors.white,
  },
  blind: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: BAR,
    borderRadius: 4,
    backgroundColor: colors.blindBar,
  },
});
