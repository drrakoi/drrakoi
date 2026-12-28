import { SND } from '../sound.js';
import { readSetting, saveSetting } from '../shared/storage.js';
export function mountPetActions(pet) {
  const status = document.querySelector('#pet-status');
  const saved = readSetting('drrakoi-bond', 0);
  let bond = Number.isFinite(saved) ? Math.max(0, saved) : 0;
  let lastAction = -1000;
  const reactions = {
    feed: { mood: 'eat', words: 'crunch. excellent bug.', sound: () => SND.eat() },
    fly: { mood: 'fly', words: 'watch these wings!', sound: () => SND.flap() },
    roar: { mood: 'fire', words: 'tiny dragon. actual fire.', sound: () => SND.roar() },
    pet: { mood: 'pet', words: 'you. i like you.', sound: () => SND.purr() }
  };
  const update = () => {
    status.textContent = bond
      ? `${bond >= 12 ? 'Best friends' : bond >= 4 ? 'He likes you' : 'Getting acquainted'} / ${bond} happy moment${bond === 1 ? '' : 's'}`
      : 'He likes his head stroked.';
  };
  update();
  for (const button of document.querySelectorAll('[data-pet-action]')) {
    button.addEventListener('click', () => {
      if (performance.now() - lastAction < 650) return;
      lastAction = performance.now();
      const action = reactions[button.dataset.petAction];
      if (!action) return;
      pet.perform(action.mood, action.words);
      action.sound();
      saveSetting('drrakoi-bond', ++bond);
      update();
    });
  }
}
