// Ein Speicher, zwei Umsetzungen: live über Firebase oder als Vorschau auf dem Gerät.
import { firebaseConfig, emulator } from './config-lesen.js';
import { storeLokal } from './store-lokal.js';

export async function createStore() {
  if (!firebaseConfig) return storeLokal(window.localStorage, window);
  const { storeFirebase } = await import('./store-firebase.js');
  return storeFirebase(firebaseConfig, emulator);
}
