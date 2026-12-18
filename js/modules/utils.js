import { SHOP } from '../config.js';

export const formatPrice = n => `${Number(n).toLocaleString('en')} ${SHOP.currency}`;

export const waLink = text => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;

export const toLatinDigits = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

export const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const normalize = text => String(text)
  .toLowerCase()
  .replace(/[ً-ْـ]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .trim();

export const debounce = (fn, ms = 200) => {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
};

export const getParam = name => new URLSearchParams(location.search).get(name);

export const safeNext = value => /^[a-z0-9-]+\.html(\?[\w=&%-]*)?$/i.test(value || '') ? value : 'index.html';

export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
