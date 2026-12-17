import { useEffect } from 'react';
import { AccessibilityInfo, Image, StyleSheet, View } from 'react-native';

/* The Jujo launch animation (growth.getjujo.com clip). It plays once, then the app opens.
 * Reduced-motion users skip the clip after a moment. */
const CLIP_MS = 3200;
const REDUCED_MS = 900;

export function LaunchSplash({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = (reduced: boolean) => {
      if (!active) return;
      timer = setTimeout(onFinish, reduced ? REDUCED_MS : CLIP_MS);
    };
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(start)
      .catch(() => start(false));
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [onFinish]);

  return (
    <View style={s.screen} accessible accessibilityLabel="Jujo">
      <Image
        source={require('../../assets/splash/launch.gif')}
        style={s.clip}
        resizeMode="cover"
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  clip: { width: '100%', height: '100%' },
});
