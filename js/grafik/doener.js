// Der Döner (oder die Yufka), der beim Bewerten auf jeden Regler reagiert.
import { ruhig } from './konfetti.js';

const mische = (a, b, t) => 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(' ') + ')';
const teil = (klasse, x, y, dreh, inhalt) => `<g transform="translate(${x} ${y}) rotate(${dreh})"><g class="teil weg ${klasse}">${inhalt}</g></g>`;
// Feste Reihenfolge, damit auch wenige Teile gleichmäßig verteilt liegen.
const VERTEILT = [4, 1, 7, 3, 9, 0, 6, 2, 8, 5];
const bogen = t => [74 + 192 * t, 122 - Math.sin(Math.PI * t) * 46];

const blatt = f => `<path d="M-19 9Q-25-3-15-7-15-17-4-14 2-22 9-14 20-15 18-5 26 2 18 10 0 16-19 9Z" fill="${f}"/><path d="M-12 6Q0-2 11-8" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.6"/>`;
const SCHNITT = ['M-29 3-22-7-8-5 3-11 17-8 30-1 23 7 11 5-1 11-15 7Z', 'M-26-3-13-10 0-6 12-10 27-4 24 5 12 10 2 6-12 10-24 6Z', 'M-30-1-17-8-3-9 9-5 24-8 28 3 14 9 3 7-9 11-22 6Z'];
const scheibe = i => `<path d="${SCHNITT[i % 3]}" fill="${['#a65c2e', '#bd7238', '#94501f'][i % 3]}" stroke="#5f2a10" stroke-width="2.6" stroke-linejoin="round"/><path d="M-19-1-6 1 6-3 20-1" fill="none" stroke="#e3a366" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M-12 5 1 4M9 2 18 3" stroke="#5f2a10" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>`;
const kraut = '<path d="M-14 6Q-6-14 2-2T16-8M-10 10Q0-6 12 4" fill="none" stroke="#9b3fae" stroke-width="4" stroke-linecap="round"/>';
const tomate = '<circle r="13" fill="#e23a22"/><circle r="9.5" fill="#f4694f"/><path d="M0-8V8M-7-4 7 4M7-4-7 4" stroke="#e23a22" stroke-width="2.5"/>';
const zwiebel = '<circle r="11" fill="none" stroke="#e9c6ef" stroke-width="3.5"/><circle r="5.5" fill="none" stroke="#e9c6ef" stroke-width="2.5"/>';
const herz = '<path d="M0 8C-16-3-9-14 0-6 9-14 16-3 0 8Z" fill="#ff5470"/>';
const stern = '<path d="M0-10 2.5-2.5 10 0 2.5 2.5 0 10-2.5 2.5-10 0-2.5-2.5Z" fill="#ffd45e"/>';
const TROPFEN = [[170, 58], [112, 44], [226, 50], [142, 36], [252, 26]];

const falafel = i => `<circle r="15" fill="${['#8a5a24', '#9c6a2c', '#7b4d1e'][i % 3]}"/><path d="M-9-5q3-5 8-4M2-8q5 1 7 5M-10 4q4 5 9 5M4 7q4-1 6-5" fill="none" stroke="#5a3712" stroke-width="2" stroke-linecap="round"/><path d="M-4-1 0 1M4-3 7-1M-2 6 1 5" stroke="#8fbf4d" stroke-width="2.4" stroke-linecap="round"/>`;
const halloumi = '<rect x="-23" y="-10" width="46" height="20" rx="5" fill="#fff1cf" stroke="#d9b777" stroke-width="2.4"/><path d="M-14-9-18 9M-3-9-7 9M8-9 4 9M19-8 15 9" stroke="#a8692a" stroke-width="3.2" stroke-linecap="round"/>';

function bild() {
  const strahlen = Array.from({ length: 12 }, (_, i) => `<path d="M170 140 158-60H182Z" transform="rotate(${i * 30} 170 140)"/>`).join('');
  const blaetter = VERTEILT.map(i => { const [x, y] = bogen(i / 9); return teil('salat', x, y - 13, (i - 4.5) * 11, i % 3 === 1 ? kraut : blatt(i % 2 ? '#58a83f' : '#7cc653')); }).join('');
  const fleisch = VERTEILT.map(i => { const reihe = i % 2, [x, y] = bogen(0.06 + i / 10.2); return teil('fleisch', x, y + 10 + reihe * 16, (i - 4.5) * 5 + (reihe ? 8 : -8), `<g class="mit-fleisch">${scheibe(i)}</g><g class="veggie">${i % 3 === 1 ? halloumi : falafel(i)}</g>`); }).join('');
  const tropfen = TROPFEN.map(([x, l]) => `<path class="tropfen weg" d="M${x - 9} 148q-1 10 1 ${l - 12}a8 8 0 0 0 16 0q2-${l - 24} 1-${l - 12}Z"/>`).join('');
  return `<svg class="doener" viewBox="0 0 340 300" role="img" aria-label="Dein Döner, wie er gerade bewertet ist">
<defs><clipPath id="tuete"><path d="M80 201 95 192 110 202 125 194 140 204 155 196 170 205 185 196 200 204 215 194 230 202 245 192 260 201 200 280Q170 300 140 280Z"/></clipPath></defs>
<g class="aura">${strahlen}</g>
<g class="teil weg service" data-ab="3"><ellipse cx="170" cy="286" rx="150" ry="13" fill="#9aa0b0"/><ellipse cx="170" cy="282" rx="150" ry="13" fill="#d5d8e2"/></g>
<g class="teil weg service" data-ab="6"><path d="M36 272 58 226 92 274Z" fill="#fff"/><path d="M58 226 92 274 74 276Z" fill="#e3dcea"/></g>
<g class="teil weg service" data-ab="8"><path d="M270 218H312L306 280H276Z" fill="#fff"/><path d="M272 236H310L308 258H274Z" fill="#2a78c2"/><text x="291" y="252" text-anchor="middle" class="ayran">AYRAN</text><rect x="266" y="211" width="50" height="8" rx="3" fill="#2a78c2"/><path d="M296 211 302 186" stroke="#e23a22" stroke-width="4" stroke-linecap="round"/></g>
<g class="koerper">
<g class="nur-doener"><path class="brot hinten" d="M54 134C62 44 278 44 286 134L188 268Q170 284 152 268Z"/></g>
<g class="nur-yufka fladen"><ellipse class="brot" cx="170" cy="152" rx="148" ry="116"/><g class="roest"><path d="M52 150 66 160M74 206 92 214M250 214 268 204M280 130 290 144M120 246 140 250M206 250 222 244"/></g></g>
<g class="fuellung">${blaetter}${fleisch}
${teil('beilage', 118, 96, 0, tomate)}${teil('beilage', 214, 92, 0, tomate)}${teil('beilage', 166, 84, 0, zwiebel)}
<path class="sosse-klecks" d="M92 138Q110 112 136 124 152 104 176 120 204 104 218 124 246 114 254 140 230 160 170 162 112 162 92 138Z"/></g>
<g class="nur-doener">
<path class="brot vorn" d="M50 142Q170 194 290 142L190 270Q170 288 150 270Z"/>
<g class="roest"><path d="M92 176 118 184M206 188 238 178M112 206 132 212M196 214 222 204"/></g>
<g class="sesam">${[[86, 162], [116, 176], [146, 180], [182, 182], [212, 174], [246, 164], [130, 192], [204, 192]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.2" transform="rotate(${i * 40} ${x} ${y})"/>`).join('')}</g>
${tropfen}
<g clip-path="url(#tuete)"><rect x="70" y="185" width="200" height="115" fill="#fff"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${78 + i * 36} 185h16L${160 + i * 4} 300h-3Z" fill="#d9321a"/>`).join('')}</g></g>
</g>
<g class="nur-yufka"><g class="rolle"><g transform="rotate(14 170 150)"><rect x="126" y="34" width="88" height="226" rx="40" class="brot"/><path d="M134 62Q150 40 170 50 190 38 206 62" fill="none" stroke="#7cc653" stroke-width="13" stroke-linecap="round"/><path d="M146 60 162 54M178 56 194 62" stroke="#a65c2e" stroke-width="9" stroke-linecap="round"/><path d="M146 88 206 128M134 108 190 146" stroke="#6b3410" stroke-opacity=".35" stroke-width="4"/>
<path d="M122 142 140 134 156 144 172 134 188 144 204 134 218 142V228Q216 270 170 270T122 228Z" fill="#d5d8e2"/><path d="M134 152 146 258M160 150 164 266M188 150 184 264M208 150 200 252M124 190 216 174M124 222 216 212" stroke="#9aa0b0" stroke-width="2"/></g></g></g>
${[0, 1, 2, 3, 4].map(i => `<g data-ab="${[2, 4, 6, 8, 10][i]}" class="teil weg muenze"><ellipse cx="38" cy="${206 - i * 9}" rx="19" ry="7" fill="#b97a00"/><ellipse cx="38" cy="${203 - i * 9}" rx="19" ry="7" fill="#ffc83d"/><ellipse cx="38" cy="${203 - i * 9}" rx="12" ry="4" fill="none" stroke="#b97a00" stroke-width="1.5"/></g>`).join('')}
${[[300, 150], [316, 118], [292, 92], [318, 64], [296, 36]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${1 + i * .12})"><g class="teil weg herz" data-ab="${[4, 6, 7, 9, 10][i]}" style="--i:${i}">${herz}</g></g>`).join('')}
${[[60, 62], [100, 30], [240, 26]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="teil weg glanz" data-ab="${8 + i}">${stern}</g></g>`).join('')}
<g class="teil weg flau" data-bis="4"><path d="M106 44q-10-12 0-22t0-20M170 34q-10-12 0-20t0-16M234 44q-10-12 0-22t0-20" fill="none" stroke="#8cc63f" stroke-width="6" stroke-linecap="round"/></g>
</svg>`;
}

export function doener(ziel) {
  ziel.innerHTML = bild();
  const svg = ziel.firstElementChild, alle = s => [...svg.querySelectorAll(s)];
  const anzahl = (s, n) => alle(s).forEach((e, i) => e.classList.toggle('weg', i >= n));
  const ab = (s, w) => alle(s).forEach(e => e.classList.toggle('weg', w < Number(e.dataset.ab)));
  const wirkung = {
    brot(w) {
      const t = Math.max(0, (w - 1) / 9);
      svg.style.setProperty('--brot', mische([244, 230, 200], [214, 142, 58], t));
      svg.style.setProperty('--brot-rand', mische([214, 196, 160], [150, 84, 24], t));
      svg.style.setProperty('--roest', t);
      alle('.sesam ellipse').forEach((e, i) => { e.style.opacity = i < w - 2 ? 1 : 0; });
    },
    fleisch(w) { anzahl('.fleisch', w); svg.classList.toggle('quillt', w >= 9); },
    salat(w) { anzahl('.salat', w); anzahl('.beilage', Math.max(0, w - 6)); },
    sosse(w) { svg.style.setProperty('--klecks', w ? (w + 1) / 11 : 0); anzahl('.tropfen', Math.floor(w / 2)); },
    preis: w => ab('.muenze', w),
    service: w => ab('.service', w),
    aura: w => svg.style.setProperty('--aura', Math.max(0, (w - 3) / 7)),
    nachbeben(w) {
      svg.classList.toggle('bebt', w <= 4); svg.style.setProperty('--beben', (5 - w) * 1.1 + 'deg');
      alle('.flau').forEach(e => e.classList.toggle('weg', w > 4)); ab('.glanz', w);
    },
    wieder: w => ab('.herz', w),
  };
  return {
    /** Ohne Wert (noch offen oder weggelassen) fehlt die Zutat. */
    setze(id, wert) { wirkung[id]?.(wert ?? (id === 'nachbeben' ? 5 : 0)); },
    sorte({ form, veggie }) { svg.classList.toggle('yufka', form === 'yufka'); svg.classList.toggle('vegetarisch', veggie); },
    /** Döner klappt zu, Yufka rollt sich ein. */
    async schliessen() {
      if (ruhig()) return;
      const lauf = (s, bilder, ms, mehr) => [...svg.querySelectorAll(s)].map(e => e.animate(bilder, { duration: ms, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards', ...mehr }).finished);
      svg.classList.remove('bebt');
      if (svg.classList.contains('yufka')) {
        await Promise.all([...lauf('.fladen', [{ transform: 'none', opacity: 1 }, { transform: 'scaleX(.3) rotate(12deg)', opacity: .9 }], 420), ...lauf('.fuellung', [{ opacity: 1 }, { opacity: 0 }], 340)]);
        lauf('.fladen', [{ opacity: .9 }, { opacity: 0 }], 90);
        await Promise.all(lauf('.rolle', [{ opacity: 0, transform: 'scale(1.15,.7)' }, { opacity: 1, transform: 'scale(.97,1.04)', offset: .6 }, { opacity: 1, transform: 'none' }], 380));
      } else await Promise.all([...lauf('.fuellung', [{ transform: 'none' }, { transform: 'translateY(34px) scale(.9,.8)' }], 420), ...lauf('.hinten', [{ transform: 'none' }, { transform: 'translateY(40px) scale(1,.72)' }], 420),
        ...lauf('.koerper', [{ transform: 'none' }, { transform: 'scale(1.06,.93)' }, { transform: 'none' }], 260, { delay: 380 })]);
      await new Promise(ok => setTimeout(ok, 180));
    },
    stups() { svg.querySelector('.koerper').animate([{ transform: 'none' }, { transform: 'scale(1.04,.96)' }, { transform: 'none' }], { duration: 220 }); },
  };
}
