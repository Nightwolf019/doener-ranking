const FORMEN = [['#58a83f', '60% 40% 70% 30%'], ['#e23a22', '50%'], ['#9b3fae', '40% 60%'], ['#ffc83d', '20%'], ['#a9602c', '45% 55% 40% 60%'], ['#fff', '50%']];
export const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Salat, Tomate, Kraut und Fleisch fliegen aus der Mitte von `ziel`. */
export function konfetti(ziel) {
  if (ruhig()) return;
  for (let i = 0; i < 70; i++) {
    const e = document.createElement('i'), [farbe, rund] = FORMEN[i % FORMEN.length], g = 8 + Math.random() * 14;
    e.className = 'konfetti';
    Object.assign(e.style, { background: farbe, borderRadius: rund, width: g + 'px', height: g * (0.5 + Math.random() * 0.6) + 'px' });
    ziel.append(e);
    const w = Math.random() * Math.PI * 2, r = 120 + Math.random() * 220, x = Math.cos(w) * r, y = Math.sin(w) * r - 160, d = Math.random() * 1080 - 540;
    e.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${x}px,${y}px) rotate(${d}deg)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.4,0,.9,.6)' },
      { transform: `translate(${x * 1.3}px,${y + 700}px) rotate(${d * 3}deg)`, opacity: 0.9 },
    ], { duration: 2200 + Math.random() * 1400, easing: 'cubic-bezier(.1,.8,.4,1)' }).finished.then(() => e.remove(), () => {});
  }
}
