import { Image, Pressable, StyleSheet } from 'react-native';

/* Small Jujo tab docked on the right edge of the screen. Tapping it opens Jujo Studio. */
export function FloatingStudio({
  onPress,
  bottom = 190,
}: {
  onPress: () => void;
  bottom?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Jujo Studio"
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 12 }}
      style={({ pressed }) => [s.tab, { bottom }, pressed && s.pressed]}
    >
      <Image
        source={require('../../assets/jujo-mark.png')}
        style={s.mark}
        resizeMode="contain"
      />
    </Pressable>
  );
}

const s = StyleSheet.create({
  tab: {
    position: 'absolute',
    right: 0,
    width: 54,
    height: 54,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#022316',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: -2, height: 3 },
    elevation: 6,
  },
  pressed: { opacity: 0.85 },
  mark: { width: 30, height: 30 },
});
