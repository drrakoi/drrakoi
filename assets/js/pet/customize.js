import { $, $$ } from '../shared/dom.js';
import { PW, PH, MW, MH, PAL, COLOURS, drawPet, drawMini } from './sprites.js';
import { SND } from '../sound.js';
import { readSetting, saveSetting } from '../shared/storage.js';
export function mountCustomization(pet) {
  const root = document.documentElement;
  const told = t => ($('#told').textContent = t),
    copy = async () => {
      try {
        await navigator.clipboard.writeText('{|..|}');
        told('Copied. Paste him somewhere useful.');
        pet.feel('happy', 1);
        SND.hi();
      } catch {
        told('Your browser blocked copying. He is easy to type, though.');
      }
    };
  $('#copy').onclick = $('#typed').onclick = copy;
  $('#cols').innerHTML =
    '<legend class="sr">Change his colour</legend>' +
    COLOURS.map(
      ([n], i) =>
        `<label title="${n}"><input type="radio" name="col" id="col${i}" value="${i}" ${i ? '' : 'checked'} aria-label="${n}"><canvas></canvas></label>`
    ).join('');
  const portrait = $('.portrait canvas').getContext('2d');
  const eggs = () =>
    $$('#cols label').forEach((l, i) => {
      const c = l.querySelector('canvas'),
        P = { ...PAL, ...COLOURS[i][1] },
        on = l.querySelector('input').checked;
      if (on) {
        drawPet(portrait, { look: 1 }, P);
        c.width = MW;
        c.height = MH;
        drawMini(c.getContext('2d'), { mood: 'stand' }, P);
      } else {
        c.width = 26;
        c.height = 32;
        const o = document.createElement('canvas');
        o.width = PW;
        o.height = PH;
        drawPet(o.getContext('2d'), { mood: 'egg', t: 1.1 }, P);
        c.getContext('2d').drawImage(o, -9, -14);
      }
      c.style.width = on ? '58px' : '34px';
    });
  eggs();
  $('#cols').onchange = e => {
    pet.palette = { ...PAL, ...COLOURS[+e.target.value][1] };
    saveSetting('drrakoi-color', +e.target.value);
    root.style.setProperty('--pet', pet.palette.v);
    eggs();
    pet.feel('happy', 1);
    SND.power();
  };
  $('#keep').onclick = async () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 1200;
      const x = c.getContext('2d'),
        o = document.createElement('canvas');
      o.width = PW;
      o.height = PH;
      drawPet(o.getContext('2d'), {}, pet.palette);
      x.imageSmoothingEnabled = false;
      x.drawImage(o, 50, 25, PW * 25, PH * 25);
      const b = await new Promise(r => c.toBlob(r, 'image/png')),
        n = 'drrakoi.png';
      if (window.claude?.use) {
        const d = await window.claude.use('downloads');
        if (!d) return told('Saving is not available here. A screenshot works too.');
        await d.save({ filename: n, data: b });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = n;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      told('Saved. Be nice to him.');
    } catch {
      told('The picture was not saved. Press the button to try again.');
    }
  };

  const saved = readSetting('drrakoi-color', 0);
  if (Number.isInteger(saved) && COLOURS[saved]) {
    $('#col' + saved).checked = true;
    pet.palette = { ...PAL, ...COLOURS[saved][1] };
    root.style.setProperty('--pet', pet.palette.v);
    eggs();
  }
}
