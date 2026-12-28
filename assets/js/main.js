import { mountTheme } from './shared/theme.js';
import { mountPetActions } from './pet/actions.js';
import { mountPet } from './pet/controller.js';
import { mountCustomization } from './pet/customize.js';
import { mountGame } from './game/mount.js';
import { mountChoir } from './choir/mount.js';
import { mountContact } from './page/contact.js';
import { mountMotion, mountScenery } from './page/motion.js';
import { mountRide } from './page/ride.js';
import { mountScrollbar } from './page/scrollbar.js';

mountTheme();
const pet = mountPet();
mountCustomization(pet);
mountPetActions(pet);
pet.game = mountGame(document.querySelector('.game'), { pal: () => pet.palette });
mountContact(pet);
const lenis = mountMotion(pet);
mountScenery(pet, lenis);
mountScrollbar(pet, lenis);
mountChoir(document.querySelector('#choir'));
mountRide(pet, lenis);
addEventListener('offline', () => pet.say('no internet. still hungry.', 4));
addEventListener('online', () => pet.say('we’re back!', 2.5));
if (
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
