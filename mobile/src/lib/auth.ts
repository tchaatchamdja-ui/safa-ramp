// Jeton d'accès stocké dans le trousseau sécurisé du téléphone (Keychain iOS / Keystore Android).
// Aperçu web (développement uniquement) : repli sur le stockage du navigateur.
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const TOKEN = 'ramp_token';
const web = Platform.OS === 'web';

export const tokenStore = {
  get: async () => (web ? globalThis.localStorage?.getItem(TOKEN) ?? null : SecureStore.getItemAsync(TOKEN)),
  set: async (t: string) => (web ? globalThis.localStorage?.setItem(TOKEN, t) : SecureStore.setItemAsync(TOKEN, t)),
  clear: async () => (web ? globalThis.localStorage?.removeItem(TOKEN) : SecureStore.deleteItemAsync(TOKEN))
};
