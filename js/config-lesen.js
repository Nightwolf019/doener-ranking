import * as config from './config.js';
export const firebaseConfig = config.firebaseConfig ?? null;
export const emulator = config.emulator ?? null; // nur in Tests gesetzt
