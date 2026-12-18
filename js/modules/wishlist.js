import { KEYS } from '../config.js';
import { load, save } from './storage.js';

const read = () => {
  const ids = load(KEYS.wishlist, []);
  return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
};

let ids = read();
const commit = () => {
  save(KEYS.wishlist, ids);
  document.dispatchEvent(new CustomEvent('wishlist:change'));
};

export const getWishlist = () => [...ids];
export const isWished = id => ids.includes(id);
export const wishCount = () => ids.length;

export function toggleWish(id) {
  const added = !ids.includes(id);
  ids = added ? [...ids, id] : ids.filter(x => x !== id);
  commit();
  return added;
}

export function clearWishlist() { ids = []; commit(); }

window.addEventListener('storage', e => {
  if (e.key === KEYS.wishlist) {
    ids = read();
    document.dispatchEvent(new CustomEvent('wishlist:change'));
  }
});
