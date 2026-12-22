// Der große Spieß: jede Schicht ist ein Laden. Gezeichnet auf Canvas, die Beschriftung liegt als echte Links darüber.
import { ruhig } from './konfetti.js';

export const HOEHE = 68, OBEN = 62, UNTEN = 46, HOECHSTENS = 8;
const TB = 768, TH = HOEHE + 16, VARIANTEN = 4;
const BRAUN = ['#8f4a22', '#a9602c', '#7a3a1b', '#b8713a', '#94501f', '#6b3014'];

/** Achse und größter Radius für eine Bühnenbreite; das CSS nutzt dieselben Anteile (--achse). */
const mass = b => { const r = Math.min(b * (b < 330 ? .23 : .265), 150); return { r, achse: r + Math.min(b * .035, 24) }; };
const radius = (i, n, r) => r * (1 - .5 * i / Math.max(4, n - 1));

function zufall(saat) { return () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }; }

/** Ein Streifen Fleischoberfläche, waagerecht nahtlos. */
function fleischbahn(nr) {
  const c = document.createElement('canvas'), z = zufall(97 + nr * 1311), g = c.getContext('2d'); c.width = TB; c.height = TH;
  g.fillStyle = BRAUN[nr % 3]; g.fillRect(0, 0, TB, TH);
  const nahtlos = malen => { for (const dx of [-TB, 0, TB]) { g.save(); g.translate(dx, 0); malen(); g.restore(); } };
  for (let y = -4, i = 0; y < TH + 8; y += 6 + z() * 5, i++) {
    const a = z() * 6.28, b = z() * 6.28, h = 2 + z() * 2.5, dick = 6 + z() * 5, farbe = BRAUN[Math.floor(z() * BRAUN.length)];
    const linie = x => y + Math.sin(x / TB * 6.283 * 3 + a) * h + Math.sin(x / TB * 6.283 * 11 + b) * 1.3;
    g.beginPath(); g.moveTo(0, linie(0)); for (let x = 8; x <= TB; x += 8) g.lineTo(x, linie(x));
    g.strokeStyle = farbe; g.lineWidth = dick; g.stroke();
    g.translate(0, dick / 2); g.strokeStyle = 'rgb(58 20 6 / .6)'; g.lineWidth = 1.5; g.stroke();
    g.translate(0, -dick * .8); g.strokeStyle = 'rgb(240 165 90 / .3)'; g.lineWidth = 1.1; g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0);
  }
  for (let i = 0; i < 120; i++) { // Röststellen und Fett
    const x = z() * TB, y = z() * TH, b = 4 + z() * 18, h = 1.2 + z() * 3, art = z();
    g.fillStyle = art < .5 ? `rgb(46 16 6 / ${.3 + z() * .4})` : art < .85 ? `rgb(232 150 74 / ${.3 + z() * .35})` : 'rgb(255 222 170 / .6)';
    nahtlos(() => { g.beginPath(); g.ellipse(x, y, b, h, (z() - .5) * .2, 0, 6.283); g.fill(); });
  }
  const v = g.createLinearGradient(0, 0, 0, TH);
  v.addColorStop(0, 'rgb(255 190 110 / .3)'); v.addColorStop(.16, 'rgb(255 190 110 / 0)'); v.addColorStop(.72, 'rgb(30 8 4 / 0)'); v.addColorStop(1, 'rgb(30 8 4 / .8)');
  g.fillStyle = v; g.fillRect(0, 0, TB, TH);
  return c;
}
let bahnen;

/** Der Gasbrenner hinter dem Spieß: Keramikwaben, zur Mitte hin heißer. */
function brenner(b, h, m, dpr) {
  const c = document.createElement('canvas'); c.width = b * dpr; c.height = h * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const l = m.achse - m.r * .96, breite = m.r * 1.92, o = 30, hoch = h - o - UNTEN + 10, z = zufall(7);
  const schein = g.createRadialGradient(m.achse, h * .45, 10, m.achse, h * .45, Math.max(b, h) * .62);
  schein.addColorStop(0, 'rgb(255 110 36 / .6)'); schein.addColorStop(.5, 'rgb(190 44 18 / .26)'); schein.addColorStop(1, 'rgb(120 20 20 / 0)');
  g.fillStyle = schein; g.fillRect(0, 0, b, h);
  g.fillStyle = '#3a0f08'; g.beginPath(); g.roundRect(l, o, breite, hoch, 10); g.fill();
  for (let y = o + 9, reihe = 0; y < o + hoch - 5; y += 9, reihe++) for (let x = l + 9 + (reihe % 2) * 5; x < l + breite - 5; x += 10) {
    const rand = Math.min((x - l) / breite, 1 - (x - l) / breite, (y - o) / hoch * 1.6, (1 - (y - o) / hoch) * 1.6) * 2, heiss = Math.min(1, rand * 1.5 + .12) * (.7 + z() * .3);
    g.fillStyle = `rgb(${150 + 105 * heiss} ${28 + 150 * heiss * heiss} ${12 + 70 * heiss ** 4})`;
    g.beginPath(); g.arc(x, y, 3.5, 0, 6.283); g.fill();
  }
  return c;
}

export function grill(buehne, { beiSchicht } = {}) {
  bahnen ??= Array.from({ length: VARIANTEN }, (_, i) => fleischbahn(i));
  const leinwand = document.createElement('canvas'); leinwand.setAttribute('aria-hidden', 'true'); buehne.prepend(leinwand);
  const g = leinwand.getContext('2d'), teile = new Map(), bewegung = matchMedia('(prefers-reduced-motion: reduce)');
  let b = 0, h = 0, dpr = 1, m = mass(320), hinten = null, n = 0, phase = 0, tempo = 1, letzte = 0, bild = 0, beendet = false;
  let glut = 1, zuendung = 0, schnitt = null, gehoben = null, angehalten = false, sichtbar = true, introEnde = null;
  const tropfen = Array.from({ length: 3 }, (_, i) => ({ t: i / 3, x: [-.4, .15, .55][i] }));

  function groesse() {
    const neuB = buehne.clientWidth, neuH = buehne.clientHeight, neuD = Math.min(Math.ceil(devicePixelRatio || 1), 2); // ganze Zahl, sonst klaffen Nähte zwischen den Streifen
    if (!neuB || (neuB === b && neuH === h && neuD === dpr)) return;
    b = neuB; h = neuH; dpr = neuD; m = mass(b);
    leinwand.width = b * dpr; leinwand.height = h * dpr;
    buehne.style.setProperty('--achse', m.achse + 'px'); buehne.style.setProperty('--fleisch', m.achse + m.r + 'px');
    hinten = brenner(b, h, m, dpr); malen();
  }

  function schicht(t, i, unten) {
    const r = t.r * m.r * (1 + .014 * Math.sin(phase * 12.566 + t.v * 2)), ru = unten * m.r, bahn = bahnen[t.v % VARIANTEN];
    const y0 = OBEN + t.y, ax = Math.round(m.achse + t.heb * 7), schritt = 2, drehung = phase + t.v * .37;
    // Senkrechte Streifen auf ganzen Pixeln, sonst entstehen Nähte.
    for (let x = -Math.floor(r / schritt) * schritt; x < r; x += schritt) {
      const mitte = x + schritt / 2, k = Math.abs(mitte) / r; if (k >= 1) continue;
      const u = (((Math.asin(mitte / r) / 6.283 + drehung) % 1) + 1) % 1, w = u * 6.283, ruhe = 1 - k ** 6; // am Rand glatt
      const rund = (1 - Math.sqrt(1 - k ** 8)) * HOEHE * .2;
      const oben = y0 - 4 + (Math.sin(w * 3 + t.v) * 2.4 + Math.sin(w * 7) * 1.4) * ruhe + rund;
      let ende = y0 + HOEHE + 3 + (Math.sin(w * 4 + t.v * 2) * 2.2 + Math.sin(w * 9) * 1.2) * ruhe;
      const rx = Math.abs(mitte); if (rx > ru) ende -= HOEHE * .82 * Math.min(1, (rx - ru) / Math.max(1, r - ru)); // schräge Kegelflanke
      if (ende <= oben) continue;
      const px = ax + x, hoch = ende - oben;
      g.drawImage(bahn, Math.min(TB - 4, u * TB), 0, 3, Math.min(TH, hoch * TH / (HOEHE + 8)), px, oben, schritt, hoch);
      const rand = Math.max(0, (k - .84) / .16), dunkel = .55 * k * k * (1 - rand);
      if (dunkel > .03) { g.fillStyle = `rgb(30 6 4 / ${dunkel.toFixed(2)})`; g.fillRect(px, oben, schritt, hoch); }
      if (rand > 0) { g.fillStyle = `rgb(255 118 40 / ${(rand * (.4 + .4 * t.heb) * glut).toFixed(2)})`; g.fillRect(px, oben, schritt, hoch); }
      if (t.heb > .02) { g.fillStyle = `rgb(255 170 80 / ${(t.heb * .2).toFixed(2)})`; g.fillRect(px, oben, schritt, hoch); }
    }
  }

  function malen() {
    if (!hinten) return;
    const jetzt = letzte / 1000, x = m.achse;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, b, h);
    g.globalAlpha = Math.max(0, glut * (ruhig() ? .9 : .86 + .09 * Math.sin(jetzt * 7.3) * Math.sin(jetzt * 3.1) + .05 * Math.sin(jetzt * 17)));
    g.drawImage(hinten, 0, 0, b, h); g.globalAlpha = 1;
    // Teller, Stange
    const boden = h - UNTEN + 16, breit = m.r * .95;
    g.fillStyle = '#7d8190'; g.beginPath(); g.ellipse(x, boden + 6, breit, 11, 0, 0, 6.283); g.fill();
    g.fillStyle = '#c9ccd6'; g.beginPath(); g.ellipse(x, boden, breit, 11, 0, 0, 6.283); g.fill();
    g.fillStyle = '#eceef3'; g.beginPath(); g.ellipse(x, boden - 1, breit * .55, 5, 0, 0, 6.283); g.fill();
    g.fillStyle = '#d9dce5'; g.fillRect(x - 3.5, 6, 7, boden - 6); g.fillStyle = '#8b8f9c'; g.fillRect(x + 1, 6, 2.5, boden - 6);
    const liste = [...teile.values()].sort((p, q) => q.y - p.y); // unten zuerst, obere liegen darüber
    liste.forEach((t, i) => { if (t.a <= .01) return; g.globalAlpha = t.a; schicht(t, i, liste[i - 1] && liste[i - 1].y - t.y < HOEHE * 1.6 ? Math.min(t.r, liste[i - 1].r) : t.r * .8); g.globalAlpha = 1; });
    haube(x);
    if (liste.length && !ruhig()) saft(liste);
    if (schnitt) messer();
  }
  /** Zwiebel, Tomate und Spitzpaprika stecken obendrauf. */
  function haube(x) {
    const oberste = Math.min(...[...teile.values()].map(t => t.y), h), y = teile.size ? Math.min(OBEN + oberste, OBEN) : OBEN + 6;
    const kugel = (yy, rx, ry, farbe, licht) => { g.fillStyle = farbe; g.beginPath(); g.ellipse(x, yy, rx, ry, 0, 0, 6.283); g.fill(); g.fillStyle = licht; g.beginPath(); g.ellipse(x - rx * .35, yy - ry * .35, rx * .28, ry * .2, -.5, 0, 6.283); g.fill(); };
    kugel(y - 8, 25, 13, '#e6c9ec', '#fff'); g.strokeStyle = '#b77cc4'; g.lineWidth = 1.5; for (const d of [-11, 0, 11]) { g.beginPath(); g.ellipse(x, y - 8, Math.abs(d) + 3, 12.5, 0, 0, 6.283); g.stroke(); }
    kugel(y - 27, 19, 13, '#e23a22', '#ff9b86');
    g.fillStyle = '#58a83f'; g.beginPath(); g.moveTo(x - 9, y - 37); g.quadraticCurveTo(x - 7, y - 54, x + 2, y - 58); g.quadraticCurveTo(x + 12, y - 48, x + 9, y - 37); g.fill();
  }
  function saft(liste) {
    const tief = Math.max(...liste.map(t => t.y)) + HOEHE;
    for (const p of tropfen) {
      const y = p.t * tief, t = liste.find(q => y >= q.y && y < q.y + HOEHE); if (!t) continue;
      const x = m.achse + p.x * t.r * m.r * .9, l = 7 + 5 * Math.sin(p.t * 9);
      g.fillStyle = 'rgb(255 214 140 / .85)'; g.beginPath(); g.ellipse(x, OBEN + y, 1.8, l, 0, 0, 6.283); g.fill();
      g.beginPath(); g.arc(x, OBEN + y + l - 1, 2.8, 0, 6.283); g.fill();
    }
  }
  function messer() {
    const { t, zeit } = schnitt, r = t.r * m.r, p = Math.min(1, zeit / .3), x = m.achse + r * .74, y = OBEN + t.y - 60 + (HOEHE + 46) * p * p;
    if (zeit > .12) { // die Scheibe
      const f = zeit - .12, sx = x + 6 + f * 130, sy = OBEN + t.y + HOEHE / 2 + 520 * f * f;
      g.save(); g.translate(sx, sy); g.rotate(f * 3.4); g.globalAlpha = Math.max(0, 1 - f * 1.4);
      g.beginPath(); g.moveTo(-9, -HOEHE * .46); g.quadraticCurveTo(24, 0, -7, HOEHE * .46); g.quadraticCurveTo(-1, 0, -9, -HOEHE * .46); g.clip();
      g.drawImage(bahnen[t.v % VARIANTEN], 80, 0, 60, TH, -12, -HOEHE / 2, 40, HOEHE); g.restore();
    }
    g.save(); g.translate(x + 5, y); g.rotate(.09); g.globalAlpha = Math.min(1, Math.max(0, (.62 - zeit) * 5));
    const stahl = g.createLinearGradient(-5, 0, 13, 0); stahl.addColorStop(0, '#fff'); stahl.addColorStop(.35, '#cfd4de'); stahl.addColorStop(1, '#8d93a3');
    g.fillStyle = stahl; g.beginPath(); g.moveTo(-3, 74); g.quadraticCurveTo(13, 60, 13, 34); g.lineTo(13, -44); g.lineTo(-3, -44); g.fill();
    g.fillStyle = '#1c0d08'; g.beginPath(); g.roundRect(-5, -104, 20, 62, 6); g.fill(); g.fillStyle = '#c9ccd6'; for (const yy of [-90, -72, -54]) { g.beginPath(); g.arc(5, yy, 2.2, 0, 6.283); g.fill(); }
    g.restore();
  }

  const fertigStellen = () => {
    for (const [id, t] of teile) { if (t.weg) { teile.delete(id); continue; } Object.assign(t, { y: t.zy, r: t.zr, a: 1, vy: 0, warte: 0 }); }
    glut = 1; zuendung = 0; tempo = 1;
  };
  function melden() { for (const [id, t] of teile) beiSchicht?.(id, t.y - t.zy, t.warte > 0 ? 0 : t.a); }
  function introFertig() { const f = introEnde; introEnde = null; f?.(); }

  function takt(zeit) {
    bild = 0; if (beendet) return;
    const dt = Math.min(.05, (zeit - letzte) / 1000 || .016);
    const unterwegs = schnitt || zuendung || [...teile.values()].some(t => t.weg || t.warte > 0 || Math.abs(t.y - t.zy) > .3 || Math.abs(t.r - t.zr) > .002 || Math.abs(t.vy) > 2 || Math.abs(t.heb - (gehoben === t.id ? 1 : 0)) > .02);
    if (!unterwegs && zeit - letzte < 30) { planen(); return; } // im Leerlauf genügen gut 30 Bilder je Sekunde
    letzte = zeit;
    if (zuendung) { zuendung += dt; glut = zuendung > .75 ? 1 : Math.max(0, zuendung / .75 - (Math.sin(zuendung * 55) > .2 ? .35 : 0)); tempo = Math.min(1, Math.max(0, (zuendung - 1.4) / .8)); if (zuendung > 2.2) zuendung = 0; }
    if (!angehalten) { phase = (phase + dt * tempo / 11) % 1; for (const p of tropfen) p.t = (p.t + dt * .09) % 1; }
    for (const [id, t] of teile) {
      if (t.warte > 0) { t.warte -= dt; continue; }
      t.vy += (190 * (t.zy - t.y) - 21 * t.vy) * dt; t.y += t.vy * dt; t.r += (t.zr - t.r) * (1 - Math.exp(-dt * 9));
      t.a += ((t.weg ? 0 : 1) - t.a) * (1 - Math.exp(-dt * 14)); t.heb += ((gehoben === id ? 1 : 0) - t.heb) * (1 - Math.exp(-dt * 16));
      if (t.weg && t.a < .03) teile.delete(id);
    }
    if (schnitt) { schnitt.zeit += dt; if (schnitt.zeit > .52) { const f = schnitt.fertig; schnitt = null; f(); } }
    melden(); malen();
    if (introEnde && !zuendung && ![...teile.values()].some(t => t.warte > 0 || Math.abs(t.y - t.zy) > 1)) introFertig();
    if (!(angehalten && !unterwegs)) planen();
  }
  function planen() { if (!bild && !beendet && sichtbar && !ruhig()) bild = requestAnimationFrame(takt); }
  function wecken() { if (ruhig()) { fertigStellen(); for (const t of teile.values()) t.heb = gehoben === t.id ? 1 : 0; melden(); malen(); introFertig(); schnitt?.fertig(); schnitt = null; } else planen(); }

  const beobachter = new ResizeObserver(groesse); beobachter.observe(buehne);
  const blick = new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar) wecken(); }); blick.observe(leinwand);
  bewegung.addEventListener('change', wecken);

  return {
    /** ids von oben nach unten; `von` liefert frühere Lagen, damit Schichten von dort aus gleiten. */
    setze(ids, von) {
      n = ids.length;
      const neu = new Set(ids);
      for (const [id, t] of teile) if (!neu.has(id)) t.weg = true;
      ids.forEach((id, i) => {
        const zy = i * HOEHE, zr = radius(i, n, 1), alt = von?.get(id);
        const t = teile.get(id) ?? { id, vy: 0, heb: 0, warte: 0, a: alt || !von ? 1 : 0, y: alt?.y ?? (von ? -HOEHE * 2.2 : zy), r: alt?.r ?? zr, v: [...id].reduce((s, z) => (s * 31 + z.charCodeAt(0)) % 997, 7) };
        t.weg = false; t.zy = zy; t.zr = zr; teile.set(id, t);
      });
      groesse(); wecken();
    },
    lagen: () => new Map([...teile].filter(([, t]) => !t.weg).map(([id, t]) => [id, { y: t.zy, r: t.zr }])),
    /** Zündet den Grill, dann fallen die Schichten von unten nach oben auf den Spieß. */
    intro(lang) {
      if (ruhig()) return Promise.resolve();
      const liste = [...teile.values()].sort((p, q) => q.zy - p.zy), ab = lang ? .55 : 0, je = Math.min(lang ? .24 : .07, (lang ? 1.3 : .35) / Math.max(1, liste.length));
      if (lang) { zuendung = .001; glut = 0; tempo = 0; }
      liste.forEach((t, i) => { t.y = -HOEHE * 2.6; t.vy = 0; t.a = 0; t.warte = ab + i * je; });
      melden(); planen();
      return new Promise(ok => { introEnde = ok; });
    },
    ueberspringen() { if (!introEnde) return; fertigStellen(); melden(); malen(); introFertig(); },
    hebe(id) { gehoben = id; wecken(); },
    schneide(id) {
      const t = teile.get(id); if (!t || ruhig()) return Promise.resolve();
      schnitt?.fertig();
      return new Promise(fertig => { schnitt = { t, zeit: 0, fertig }; planen(); setTimeout(fertig, 900); }); // läuft kein Bild, trotzdem weiter
    },
    halte(an) { angehalten = an; wecken(); },
    ende() { beendet = true; cancelAnimationFrame(bild); beobachter.disconnect(); blick.disconnect(); bewegung.removeEventListener('change', wecken); introFertig(); schnitt?.fertig(); leinwand.remove(); },
  };
}
