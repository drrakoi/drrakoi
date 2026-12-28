import { $, $$, esc } from '../shared/dom.js';
import { CONFIG } from '../config.js';
import { SND } from '../sound.js';
export function mountContact(pet) {
  const C = CONFIG;
  $('#reach').innerHTML = C.email
    ? `<a class="link" href="mailto:${esc(C.email)}">${esc(C.email)}</a>`
    : `<a class="link" href="https://github.com/${esc(C.github)}">Find me on GitHub</a>`;
  const ta = $('#ms'),
    meter = $('#meter');
  meter.innerHTML = '<i></i>'.repeat(12) + '<span></span>';
  const cells = [...meter.querySelectorAll('i')],
    fit = () => {
      ta.style.height = 'auto';
      ta.style.height = Math.min(320, ta.scrollHeight) + 'px';
      const n = ta.value.trim().length,
        k = Math.min(12, Math.ceil(n / 12));
      cells.forEach((c, i) => c.classList.toggle('on', i < k));
      meter.querySelector('span').textContent = !n
        ? 'He reads everything.'
        : k < 5
          ? 'Go on...'
          : k < 12
            ? "That's a good start."
            : 'He likes this one.';
    };
  fit();
  $('#form').addEventListener('input', e => {
    pet.type();
    if (e.target.matches('input:not([type=checkbox]),textarea')) SND.key();
    e.target.closest('.field')?.classList.remove('bad');
    fit();
  });
  $('#form').addEventListener('focusin', e => {
    const f = e.target.closest('[data-field]');
    if (f) pet.focusField(f);
  });
  $('#form').addEventListener('focusout', () =>
    setTimeout(() => {
      if (!document.activeElement?.closest('[data-field]')) {
        pet.focusField(null);
        pet.wake();
      }
    }, 60)
  );
  $('#form').onsubmit = async e => {
    e.preventDefault();
    const n = $('#nm').value.trim(),
      m = ta.value.trim(),
      s = $('#sent'),
      need = $$('#needs :checked').map(i => i.value);
    if (!m) {
      s.textContent = 'Write a line about it first.';
      const f = ta.closest('.field');
      f.classList.remove('bad');
      void f.offsetWidth;
      f.classList.add('bad');
      SND.hit();
      ta.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(
        `Hi Kejdi,\n\n${m}${need.length ? `\n\nI need: ${need.join(', ')}` : ''}${n ? `\n\n${n}` : ''}`
      );
      s.textContent = 'Copied, and Drrakoi approves. Now send it to me.';
      pet.wake();
      pet.say('good one');
      pet.feel('happy', 1.2);
      SND.win();
    } catch {
      s.textContent = 'Your browser blocked copying. Select your text and copy it by hand.';
    }
  };
}
