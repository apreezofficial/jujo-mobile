import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

/* Small Jujo tab docked on the right edge of the screen. Tapping it opens Jujo Studio. */
export function FloatingStudio({
  onPress,
  bottom = 190,
  unreadCount = 0,
}: {
  onPress: () => void;
  bottom?: number;
  unreadCount?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0
          ? `Open Jujo Studio, ${unreadCount} new message${
              unreadCount === 1 ? '' : 's'
            }`
          : 'Open Jujo Studio'
      }
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 12 }}
      style={({ pressed }) => [s.tab, { bottom }, pressed && s.pressed]}
    >
      <Image
        source={require('../../assets/jujo-mark.png')}
        style={s.mark}
        resizeMode="contain"
      />
      {unreadCount > 0 && (
        <View style={s.badge}>
          <Text style={s.badgeText}>
            {unreadCount > 9 ? '9+' : String(unreadCount)}
          </Text>
        </View>
      )}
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
  badge: {
    position: 'absolute',
    top: -6,
    left: -6,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    backgroundColor: '#D92D20',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
