import { Platform } from 'react-native';
import { getApp } from '@react-native-firebase/app';
import {
  getToken,
  initializeAppCheck,
  ReactNativeFirebaseAppCheckProvider,
  type AppCheck,
} from '@react-native-firebase/app-check';

let initialization: Promise<void> | null = null;
let appCheckInstance: AppCheck | null = null;

export function initializeNativeAppCheck(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  if (!initialization) {
    initialization = (async () => {
      const provider = new ReactNativeFirebaseAppCheckProvider();
      provider.configure({
        android: { provider: 'playIntegrity' },
        apple: { provider: 'appAttestWithDeviceCheckFallback' },
      });
      appCheckInstance = initializeAppCheck(getApp(), {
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
  if (!appCheckInstance) throw new Error('Firebase App Check did not initialize.');
  const result = await getToken(appCheckInstance);
  return result.token;
}
