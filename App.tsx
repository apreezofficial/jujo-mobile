import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthFlow } from './src/features/auth/AuthFlow';
import { ConfirmHost, ToastHost } from './src/components/Toast';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AuthFlow />
      <ToastHost />
      <ConfirmHost />
    </SafeAreaProvider>
  );
}
