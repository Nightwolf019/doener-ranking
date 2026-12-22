// Der drehende Dönerspieß. Die Fleischschichten wiederholen sich alle 50 Einheiten und
// wandern unter einer festen Form entlang, das wirkt wie eine Drehung.
let nr = 0;
const BRAUN = ['#8f4a22', '#a9602c', '#7a3a1b', '#b8713a', '#94501f'];
const FORM = 'M20 27 Q50 15 80 27 Q87 66 75 112 Q67 139 50 142 Q33 139 25 112 Q13 66 20 27Z';

function schichten() {
  let s = '';
  for (let i = 0, y = 14; y < 146; i++, y += 9) {
    const h = 3 + (i % 3), v = (i * 17) % 50;
    let welle = `M${-50 - v} ${y}`;
    for (let x = -50 - v; x < 200; x += 50) welle += `q12.5 ${-h} 25 0t25 0`;
    s += `<path d="${welle}V${y + 14}H${-50 - v}Z" fill="${BRAUN[i % 5]}"/><path d="${welle}" fill="none" stroke="#5a2510" stroke-opacity=".55" stroke-width="1.4"/>`;
    for (let x = -50; x < 200; x += 50) s += `<ellipse cx="${x + (i * 23) % 50}" cy="${y + 6}" rx="${5 + i % 3}" ry="1.8" fill="${i % 2 ? '#e09a55' : '#4f200d'}" opacity=".6"/>`;
  }
  return s;
}

export function spiessSvg(note = 10) {
  const id = 'spiess' + nr++, dicke = 0.62 + 0.38 * (note / 10);
  return `<svg class="spiess" viewBox="0 0 100 170" aria-hidden="true">
<defs><clipPath id="${id}c"><path d="${FORM}"/></clipPath>
<linearGradient id="${id}g"><stop offset="0" stop-color="#2b0d05" stop-opacity=".75"/><stop offset=".3" stop-color="#ffb35c" stop-opacity=".35"/><stop offset=".55" stop-color="#ffb35c" stop-opacity="0"/><stop offset="1" stop-color="#2b0d05" stop-opacity=".8"/></linearGradient></defs>
<rect x="48" y="2" width="4" height="160" rx="2" fill="#c9ccd6"/>
<g transform="translate(50 0) scale(${dicke.toFixed(3)} 1) translate(-50 0)">
<g clip-path="url(#${id}c)"><g class="spiess-dreh">${schichten()}</g><rect width="100" height="170" fill="url(#${id}g)"/></g></g>
<path d="M39 20q11-10 22 0l-3 6H42z" fill="#e23a22"/><path d="M42 13q8-7 16 0l-3 5H45z" fill="#58a83f"/>
<ellipse cx="50" cy="160" rx="30" ry="5" fill="#8b8f9c"/><ellipse cx="50" cy="158" rx="30" ry="5" fill="#c9ccd6"/>
<path class="spiess-saft" d="M50 142q-2 5 0 7q2-2 0-7" fill="#ffb35c"/></svg>`;
}
