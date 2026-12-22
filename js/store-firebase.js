import * as fb from '../vendor/firebase.js';

const GRUPPENKONTO = 'gruppe@doener-ranking.example';
const SAMMLUNGEN = ['personen', 'laeden', 'bewertungen'];
const MELDUNGEN = {
  'auth/invalid-credential': 'Falsches Passwort.',
  'auth/wrong-password': 'Falsches Passwort.',
  'auth/user-not-found': 'Das Gruppenkonto fehlt noch in Firebase.',
  'auth/network-request-failed': 'Keine Verbindung. Bist du online?',
  'auth/too-many-requests': 'Zu viele Versuche. Warte ein paar Minuten.',
  'permission-denied': 'Firebase hat den Zugriff abgelehnt. Stimmen die Regeln?',
};
const lesbar = e => new Error(MELDUNGEN[e.code] ?? `Etwas ging schief (${e.code ?? e.message}).`);

export function storeFirebase(config, emulator) {
  const app = fb.initializeApp(config);
  const auth = fb.initializeAuth(app, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
  // Der Zwischenspeicher hält Lesen und Schreiben auch ohne Netz am Laufen.
  const db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  if (emulator) {
    fb.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    fb.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  let fehlerHoerer = () => {};
  const fehler = e => fehlerHoerer(lesbar(e));
  // Nicht abwarten: ohne Netz löst sich das Versprechen erst bei der nächsten Verbindung ein.
  const setzen = (sammlung, { id, ...daten }) => { fb.setDoc(fb.doc(db, sammlung, id), daten).catch(fehler); };
  const loeschen = (sammlung, id) => { fb.deleteDoc(fb.doc(db, sammlung, id)).catch(fehler); };

  return {
    modus: 'live',
    angemeldet: () => new Promise(ok => { const stop = fb.onAuthStateChanged(auth, n => { stop(); ok(!!n); }); }),
    async anmelden(passwort) {
      try { await fb.signInWithEmailAndPassword(auth, GRUPPENKONTO, passwort); } catch (e) { throw lesbar(e); }
    },
    onFehler(cb) { fehlerHoerer = cb; },
    abonnieren(cb) {
      const stand = {};
      const stops = SAMMLUNGEN.map(s => fb.onSnapshot(fb.collection(db, s), schnappschuss => {
        stand[s] = schnappschuss.docs.map(d => ({ id: d.id, ...d.data() }));
        if (SAMMLUNGEN.every(n => stand[n])) cb({ ...stand });
      }, fehler));
      return () => stops.forEach(s => s());
    },
    personSpeichern: p => setzen('personen', p),
    ladenSpeichern: l => setzen('laeden', l),
    ladenLoeschen: id => loeschen('laeden', id),
    bewertungSpeichern: b => setzen('bewertungen', b),
    bewertungLoeschen: id => loeschen('bewertungen', id),
  };
}
