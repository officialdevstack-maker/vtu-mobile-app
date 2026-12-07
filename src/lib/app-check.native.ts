import * as Crypto from "expo-crypto";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { api } from "@/api/client";

const INSTALLATION_ID_KEY = "spur_installation_id";
let cachedInstallationId: string | null = null;
let installationIdInFlight: Promise<string> | null = null;
let registrationInFlight: Promise<string> | null = null;
let registrationComplete = false;
let registrationGeneration = 0;

async function getInstallationId(): Promise<string> {
  if (cachedInstallationId) return cachedInstallationId;
  if (installationIdInFlight) return installationIdInFlight;

  const pending = (async () => {
    const storedId = await SecureStore.getItemAsync(INSTALLATION_ID_KEY);
    if (
      storedId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storedId)
    ) {
      cachedInstallationId = storedId;
      return storedId;
    }

    const installationId = Crypto.randomUUID();
    await SecureStore.setItemAsync(INSTALLATION_ID_KEY, installationId);
    cachedInstallationId = installationId;
    return installationId;
  })();
  installationIdInFlight = pending;
  try {
    return await pending;
  } finally {
    if (installationIdInFlight === pending) installationIdInFlight = null;
  }
}

async function registerInstallation(): Promise<string> {
  if (registrationComplete) return getInstallationId();
  if (registrationInFlight) return registrationInFlight;
  const generation = registrationGeneration;
  const pending = (async () => {
    const installationId = await getInstallationId();
    const appVersion = Constants.expoConfig?.version ?? "unknown";
    await api.post<{ registered: boolean }>("/app-installations/register", {
      installationId,
      appVersion,
      osVersion: String(Platform.Version).slice(0, 40),
    });
    return installationId;
  })();
  registrationInFlight = pending;

  try {
    const installationId = await pending;
    if (generation === registrationGeneration) registrationComplete = true;
    return installationId;
  } finally {
    if (registrationInFlight === pending) registrationInFlight = null;
  }
}

export async function registerNativeAppInstallation(): Promise<void> {
  if (Platform.OS !== "android") return;
  await registerInstallation();
}

export async function initializeNativeAppInstallation(): Promise<void> {
  if (Platform.OS !== "android") return;
  await getInstallationId();
}

export async function getNativeAppCheckToken(): Promise<string | null> {
  if (Platform.OS !== "android") return null;
  return registerInstallation();
}

export function clearNativeAppInstallationCache(): void {
  registrationGeneration += 1;
  registrationInFlight = null;
  registrationComplete = false;
}
