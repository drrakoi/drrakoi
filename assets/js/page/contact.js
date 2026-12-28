import { $, $$, esc } from '../shared/dom.js';
import { CONFIG } from '../config.js';
import { SND } from '../sound.js';
import { drawHead } from '../pet/sprites.js';
/* A letter to fill in. Sending it copies the text; with an email in config.js it also opens a draft. */
export function mountContact(pet) {
  const form = $('#form'),
    ta = $('#ms'),
    sent = $('#sent'),
    reach = $('#reach');
  reach.innerHTML = CONFIG.email
    ? `<a class="link" href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a>`
    : `<a class="link" href="https://github.com/${esc(CONFIG.github)}">Find me on GitHub</a>`;
  const stamp = () => drawHead($('#stamp').getContext('2d'), pet.palette);
  stamp();
  addEventListener('drrakoi:colour', stamp);
  const fit = () => {
    ta.style.height = 'auto';
    ta.style.height = Math.min(320, ta.scrollHeight) + 'px';
  };
  fit();
  form.addEventListener('input', e => {
    form.classList.remove('sealed');
    if (e.target.matches('input:not([type=checkbox]),textarea')) {
      pet.type();
      SND.key();
    }
    e.target.closest('.blank')?.classList.remove('bad');
    fit();
  });
  form.addEventListener('focusin', e => {
    const f = e.target.closest('[data-field]');
    if (f) pet.focusField(f);
  });
  form.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!document.activeElement?.closest('[data-field]')) {
        pet.focusField(null);
        pet.wake();
      }
    }, 60)
  );
  form.onsubmit = async e => {
    e.preventDefault();
    const name = $('#nm').value.trim(),
      making = ta.value.trim(),
      need = $$('#needs :checked').map(i => i.value);
    if (!making) {
      sent.textContent = "Tell me what you're making first.";
      const f = ta.closest('.blank');
      f.classList.remove('bad');
      void f.offsetWidth;
      f.classList.add('bad');
      SND.hit();
      ta.focus();
      return;
    }
    const letter = [
      'Dear Kejdi,',
      `${name ? `my name is ${name} and ` : ''}I'm making ${making}`,
      need.length ? `I could use a hand with ${need.join(', ')}.` : '',
      name
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(letter);
      form.classList.add('sealed');
      sent.textContent = CONFIG.email
        ? 'Sealed and copied. Your mail app has a draft.'
        : 'Sealed and copied. Paste it wherever you want to reach me.';
      pet.wake();
      pet.perform('fire', 'sealed!');
      SND.fire();
      SND.win();
      if (CONFIG.email)
        location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('A letter for you')}&body=${encodeURIComponent(letter)}`;
    } catch {
      sent.textContent = 'Your browser blocked copying. Select your text and copy it by hand.';
    }
  };
}
