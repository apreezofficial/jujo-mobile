import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.screen}>
        <View>
          <Text style={styles.title}>Jujo</Text>
          <Text style={styles.subtitle}>Ready to build.</Text>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  title: {
    fontSize: 40,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  subtitle: { fontSize: 18, marginTop: 12, color: '#475569' },
});
