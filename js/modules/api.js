import { API } from '../config.js';
import { wait } from './utils.js';

let cache = null;

const shouldFail = () => new URLSearchParams(location.search).has('simulateError');

export async function fetchJSON(url) {

  if (location.protocol === 'file:' && window.WASAN_PRODUCTS_DATA) return window.WASAN_PRODUCTS_DATA;
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`تعذّر تحميل البيانات (${response.status})`);
  return response.json();
}

export async function fetchProducts() {
  await wait(API.delay);
  if (shouldFail()) throw new Error('خطأ تجريبي في الاتصال بالخادم');
  if (cache) return cache;
  try {
    const { products } = await fetchJSON(API.products);
    if (!Array.isArray(products)) throw new Error('شكل البيانات غير صحيح');
    cache = products;
    return cache;
  } catch (error) {
    throw new Error(error instanceof TypeError
      ? 'تعذّر الاتصال. تأكدي من الإنترنت ثم حاولي مجدداً.'
      : error.message);
  }
}

export const findById = (products, id) => products.find(p => p.id === id);
