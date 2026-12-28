import { $, $$, reducedMotion } from '../shared/dom.js';
import { PW, PH, MW, MH, PAL, COLOURS, drawPet, drawMini } from './sprites.js';
import { landscape } from '../shared/landscape.js';
import { SND } from '../sound.js';
import { readSetting, saveSetting } from '../shared/storage.js';
/* Adopt him: pick an egg, sign your name, keep the certificate. The page shows the very picture you save. */
const NATURE = [
  'Curious, a bit nosy',
  'Calm, grows on you',
  'Warm, runs hot',
  'Goes with the flow'
];
const W = 1200,
  H = 800;
export function mountCustomization(pet) {
  const root = document.documentElement,
    calm = reducedMotion(),
    cert = $('#cert'),
    x = cert.getContext('2d'),
    owner = $('#owner'),
    sprite = Object.assign(document.createElement('canvas'), { width: PW, height: PH }),
    view = Object.assign(document.createElement('canvas'), { width: 84, height: 88 }),
    told = t => ($('#told').textContent = t),
    today = new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  let chosen = 0,
    hatched = -9,
    t = 0,
    seen = false;
  const licence = () => {
    let n = 7 + chosen * 131;
    for (const c of owner.value.trim().toLowerCase()) n = (n * 31 + c.codePointAt(0)) % 9000;
    return 'DRK-' + (1000 + n);
  };
  const text = (s, px, py, size, colour, face = "400 #px 'Jersey 10'", max) => {
    x.fillStyle = colour;
    x.font = face.replace('#', size);
    x.fillText(s, px, py, max);
  };
  function paint() {
    const P = pet.palette,
      ink = '#160638',
      small = "600 #px 'Host Grotesk'";
    x.imageSmoothingEnabled = false;
    x.fillStyle = '#fffaf0';
    x.fillRect(0, 0, W, H);
    // stepped frame
    x.fillStyle = ink;
    for (const [a, b, w, h] of [
      [44, 24, W - 88, 8],
      [44, H - 32, W - 88, 8],
      [24, 44, 8, H - 88],
      [W - 32, 44, 8, H - 88]
    ])
      x.fillRect(a, b, w, h);
    x.fillStyle = P.v;
    for (const a of [32, W - 44]) for (const b of [32, H - 44]) x.fillRect(a, b, 12, 12);
    text('Certificate of adoption', 80, 134, 100, ink);
    // his portrait, on his own hill
    const since = t - hatched,
      mood = since < 0.9 ? 'crack' : since < 2.2 ? 'happy' : 'idle',
      v = view.getContext('2d');
    v.fillStyle = '#f1ecff';
    v.fillRect(0, 0, 84, 88);
    landscape(v, 84, 86, 0, 0, false);
    v.fillStyle = ink;
    v.fillRect(0, 86, 84, 2);
    x.drawImage(view, 80, 176, 420, 440);
    drawPet(sprite.getContext('2d'), { t, mood, look: 1, blink: !calm && t % 3.7 < 0.14 }, P);
    x.drawImage(sprite, 92, 606 - PH * 9, PW * 9, PH * 9);
    // the paperwork
    const name = owner.value.trim();
    [
      ['Now lives with', name || 'Your name here', name ? P.T : '#75698f'],
      ['Breed', `${COLOURS[chosen][0]} bolla`, ink],
      ['Nature', NATURE[chosen], ink]
    ].forEach(([label, value, colour], i) => {
      const y = 200 + i * 118;
      text(label, 550, y, 22, '#584d70', small);
      text(value, 550, y + 56, 64, colour, undefined, 570);
      x.fillStyle = '#ddd2ff';
      x.fillRect(550, y + 72, 570, 4);
    });
    text('Licence', 550, 554, 22, '#665b7d', small);
    text(licence(), 550, 604, 52, ink);
    text('Adopted', 850, 554, 22, '#665b7d', small);
    text(today, 850, 604, 52, ink);
    text('{|..|}', 80, 716, 92, P.T);
    text('His signature. He did it himself.', 80, 750, 20, '#665b7d', small);
    // rubber stamp
    x.save();
    x.translate(1010, 690);
    x.rotate(-0.12);
    x.strokeStyle = x.fillStyle = P.O;
    x.lineWidth = 6;
    x.strokeRect(-122, -38, 244, 76);
    x.textAlign = 'center';
    text('BUG FREE*', 0, 16, 60, P.O);
    x.restore();
    text('*mostly', 1064, 750, 18, '#665b7d', small);
    cert.setAttribute(
      'aria-label',
      `Certificate of adoption: a ${COLOURS[chosen][0].toLowerCase()} dragon${name ? `, now living with ${name}` : ''}, licence ${licence()}`
    );
  }
  const eggs = () =>
    $$('#cols label').forEach((l, i) => {
      const c = l.querySelector('canvas'),
        P = { ...PAL, ...COLOURS[i][1] };
      if (i === chosen) {
        c.width = MW;
        c.height = MH;
        drawMini(c.getContext('2d'), { mood: 'stand' }, P);
      } else {
        c.width = 26;
        c.height = 32;
        const o = Object.assign(document.createElement('canvas'), { width: PW, height: PH });
        drawPet(o.getContext('2d'), { mood: 'egg', t: 1.1 }, P);
        c.getContext('2d').drawImage(o, -9, -14);
      }
    });
  const choose = i => {
    chosen = i;
    pet.palette = { ...PAL, ...COLOURS[i][1] };
    root.style.setProperty('--pet', pet.palette.v);
    root.style.setProperty('--crest', pet.palette.o);
    root.style.setProperty('--deep', pet.palette.T);
    root.style.setProperty('--bright', pet.palette.B);
    dispatchEvent(new Event('drrakoi:colour'));
    eggs();
    paint();
  };
  $('#cols').insertAdjacentHTML(
    'beforeend',
    COLOURS.map(
      ([n], i) =>
        `<label><input type="radio" name="col" id="col${i}" value="${i}"><canvas aria-hidden="true"></canvas><span>${n}</span></label>`
    ).join('')
  );
  $('#cols').onchange = e => {
    hatched = calm ? -9 : t;
    saveSetting('drrakoi-color', +e.target.value);
    choose(+e.target.value);
    pet.feel('happy', 1);
    SND.power();
  };
  owner.addEventListener('input', () => {
    SND.key();
    paint();
  });
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText('{|..|}');
      told('Copied. Paste him somewhere useful.');
      pet.feel('happy', 1);
      SND.hi();
    } catch {
      told('Your browser blocked copying. He is easy to type, though.');
    }
  };
  $('#keep').onclick = async () => {
    try {
      hatched = -9;
      await document.fonts.ready;
      paint();
      const blob = await new Promise(r => cert.toBlob(r, 'image/png')),
        a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'drrakoi-adoption.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      told('Saved. Be nice to him.');
      SND.win();
    } catch {
      told('The certificate was not saved. Press the button to try again.');
    }
  };
  const saved = readSetting('drrakoi-color', 0),
    first = Number.isInteger(saved) && COLOURS[saved] ? saved : 0;
  $('#col' + first).checked = true;
  choose(first);
  // canvas text needs the fonts to be there first
  Promise.all([
    document.fonts.load("64px 'Jersey 10'"),
    document.fonts.load("600 22px 'Host Grotesk'")
  ]).then(paint, () => {});
  if (calm) return;
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(cert);
  setInterval(() => {
    if (!seen || document.hidden) return;
    t += 0.125;
    paint();
  }, 125);
}
