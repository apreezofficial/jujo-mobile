import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function BrandLockup() {
  return (
    <View accessibilityLabel="Jujo" accessible style={styles.row}>
      <Image
        source={require('../assets/jujo-mark.png')}
        style={styles.mark}
        accessibilityIgnoresInvertColors
      />
      <Text style={styles.word}>Jujo</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mark: { width: 31, height: 31 },
  word: { fontSize: 21, fontWeight: '700', color: colors.primary },
});
