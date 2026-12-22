import * as fb from '../vendor/firebase.js';

const GRUPPENKONTO = 'gruppe@doener-ranking.example';
const SAMMLUNGEN = ['personen', 'laeden', 'bewertungen'];
const NACHTRAG = 'doener-nachtrag-v1';
const MELDUNGEN = {
  'auth/invalid-credential': 'Falsches Passwort.',
  'auth/wrong-password': 'Falsches Passwort.',
  'auth/user-not-found': 'Das Gruppenkonto fehlt noch in Firebase.',
  'auth/network-request-failed': 'Keine Verbindung. Bist du online?',
  'auth/too-many-requests': 'Zu viele Versuche. Warte ein paar Minuten.',
  'permission-denied': 'Firebase hat den Zugriff abgelehnt. Stimmen die Regeln?',
};
const lesbar = e => new Error(MELDUNGEN[e.code] ?? `Etwas ging schief (${e.code ?? e.message}).`);

// Beim Start fragt Firebase das Konto ab und wartet bei schlechtem Empfang bis zu 30 Sekunden.
// Nach 4 Sekunden abgebrochen, gilt die gespeicherte Anmeldung weiter.
function kontoabfrageBegrenzen() {
  const echt = window.fetch.bind(window);
  window.fetch = (ziel, optionen) => {
    if (!String(ziel?.url ?? ziel).includes('accounts:lookup')) return echt(ziel, optionen);
    const abbruch = new AbortController(), uhr = setTimeout(() => abbruch.abort(), 4000);
    return echt(ziel, { ...optionen, signal: abbruch.signal }).finally(() => clearTimeout(uhr));
  };
}

// Vom Server abgelehnte Einträge bleiben auf dem Gerät und werden beim nächsten Anmelden oder Start erneut gesendet.
const nachtrag = {
  lesen() { try { return JSON.parse(localStorage.getItem(NACHTRAG)) ?? {}; } catch { return {}; } },
  setzen(schluessel, eintrag) {
    const alle = this.lesen();
    if (eintrag) alle[schluessel] = eintrag; else if (schluessel in alle) delete alle[schluessel]; else return;
    localStorage.setItem(NACHTRAG, JSON.stringify(alle));
  },
};

export function storeFirebase(config, emulator) {
  kontoabfrageBegrenzen();
  const app = fb.initializeApp(config);
  const auth = fb.initializeAuth(app, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
  // Der Zwischenspeicher hält Lesen und Schreiben auch ohne Netz am Laufen.
  const db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  if (emulator) {
    fb.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    fb.connectFirestoreEmulator(db, '127.0.0.1', 8080);
    window.abmeldenFuerTest = () => fb.signOut(auth);
  }
  let fehlerHoerer = () => {}, abgemeldetHoerer = () => {}, datenHoerer = null, stops = [], drin = false;
  const fehler = e => { if (drin) fehlerHoerer(lesbar(e)); };

  // Nicht abwarten: ohne Netz löst sich das Versprechen erst bei der nächsten Verbindung ein.
  function setzen(sammlung, { id, ...daten }) {
    const schluessel = sammlung + '/' + id;
    fb.setDoc(fb.doc(db, sammlung, id), daten).then(() => nachtrag.setzen(schluessel, null), e => {
      try { nachtrag.setzen(schluessel, { sammlung, id, daten }); } catch { return fehler(e); }
      fehlerHoerer(new Error('Firebase hat den Eintrag nicht angenommen. Er ist auf diesem Gerät aufgehoben und wird beim nächsten Start erneut gesendet.'));
    });
  }
  function loeschen(sammlung, id) { nachtrag.setzen(sammlung + '/' + id, null); fb.deleteDoc(fb.doc(db, sammlung, id)).catch(fehler); }

  function verbinden() {
    stops.forEach(s => s());
    const stand = {};
    stops = SAMMLUNGEN.map(s => fb.onSnapshot(fb.collection(db, s), schnappschuss => {
      stand[s] = schnappschuss.docs.map(d => ({ id: d.id, ...d.data() }));
      if (SAMMLUNGEN.every(n => stand[n])) datenHoerer({ ...stand });
    }, fehler));
  }
  function nachreichen() { for (const { sammlung, id, daten } of Object.values(nachtrag.lesen())) setzen(sammlung, { id, ...daten }); }

  const ersterStand = new Promise(ok => fb.onAuthStateChanged(auth, nutzer => {
    const war = drin; drin = !!nutzer; ok(drin);
    if (drin && !war) { if (datenHoerer) verbinden(); nachreichen(); }
    if (!drin && war) abgemeldetHoerer();
  }));

  return {
    modus: 'live',
    angemeldet: () => ersterStand,
    async anmelden(passwort) {
      try { await fb.signInWithEmailAndPassword(auth, GRUPPENKONTO, passwort); } catch (e) { throw lesbar(e); }
    },
    onFehler(cb) { fehlerHoerer = cb; },
    onAbgemeldet(cb) { abgemeldetHoerer = cb; },
    abonnieren(cb) { datenHoerer = cb; verbinden(); return () => stops.forEach(s => s()); },
    personSpeichern: p => setzen('personen', p),
    personLoeschen: id => loeschen('personen', id),
    ladenSpeichern: l => setzen('laeden', l),
    ladenLoeschen: id => loeschen('laeden', id),
    bewertungSpeichern: b => setzen('bewertungen', b),
    bewertungLoeschen: id => loeschen('bewertungen', id),
  };
}
