import { Platform } from 'react-native';
import appCheck, { ReactNativeFirebaseAppCheckProvider } from '@react-native-firebase/app-check';

let initialization: Promise<void> | null = null;

export function initializeNativeAppCheck(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  if (!initialization) {
    initialization = (async () => {
      const provider = new ReactNativeFirebaseAppCheckProvider();
      provider.configure({
        android: { provider: 'playIntegrity' },
        apple: { provider: 'appAttestWithDeviceCheckFallback' },
      });
      await appCheck().initializeAppCheck({
        provider,
        isTokenAutoRefreshEnabled: true,
      });
    })();
  }
  return initialization;
}

export async function getNativeAppCheckToken(): Promise<string | null> {
  if (Platform.OS !== 'android') return null;
  await initializeNativeAppCheck();
  const result = await appCheck().getToken();
  return result.token;
}
