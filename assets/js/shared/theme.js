import { readSetting, saveSetting } from './storage.js';
/* Light or dark. Follows the device until someone uses the switch. A tiny script in each page's head
   sets data-theme before the first paint; this keeps it up to date and tells the canvases. */
export const isNight = () => document.documentElement?.dataset.theme === 'dark';
/* bugs are drawn with dark lines, which would vanish at night */
export const bugLines = () => (isNight() ? '#cbbcf5' : '#160638');
const setTheme = theme => {
  document.documentElement.dataset.theme = theme;
  const bar = document.querySelector('meta[name="theme-color"]');
  if (bar) bar.content = theme === 'dark' ? '#190d36' : '#ffffff';
  for (const b of document.querySelectorAll('[data-theme-switch]'))
    b.setAttribute('aria-pressed', theme === 'dark');
  dispatchEvent(new Event('drrakoi:theme'));
};
export function mountTheme() {
  setTheme(isNight() ? 'dark' : 'light');
  document.addEventListener('click', e => {
    if (!e.target.closest?.('[data-theme-switch]')) return;
    const theme = isNight() ? 'light' : 'dark';
    saveSetting('drrakoi-theme', theme);
    setTheme(theme);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!['light', 'dark'].includes(readSetting('drrakoi-theme', null)))
      setTheme(e.matches ? 'dark' : 'light');
  });
}
