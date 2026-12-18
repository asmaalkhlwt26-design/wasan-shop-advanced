import { KEYS, MAX_QTY, SHIPPING, COUPONS } from '../config.js';
import { load, save, remove } from './storage.js';

const clean = raw => Array.isArray(raw)
  ? raw.filter(i => i && typeof i.id === 'string' && i.size && i.qty > 0)
      .map(i => ({ id: i.id, size: String(i.size), qty: Math.min(MAX_QTY, Math.floor(i.qty)) }))
  : [];

let cart = clean(load(KEYS.cart, []));

const commit = () => {
  save(KEYS.cart, cart);
  document.dispatchEvent(new CustomEvent('cart:change'));
};

export const getCart = () => cart.map(item => ({ ...item }));
export const cartCount = () => cart.reduce((n, i) => n + i.qty, 0);

export function addToCart(product, size = product.sizes[0], qty = 1) {
  const existing = cart.find(i => i.id === product.id && i.size === size);
  if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + qty);
  else cart.push({ id: product.id, size, qty: Math.min(MAX_QTY, qty) });
  commit();
}

export function removeFromCart(id, size) {
  cart = cart.filter(i => !(i.id === id && i.size === size));
  commit();
}

export function changeQty(id, size, delta) {
  const item = cart.find(i => i.id === id && i.size === size);
  if (!item) return;
  item.qty = Math.max(1, Math.min(MAX_QTY, item.qty + delta));
  commit();
}

export function clearCart() { cart = []; commit(); }

export const cartLines = products => cart
  .map(item => ({ ...item, product: products.find(p => p.id === item.id) }))
  .filter(line => line.product)
  .map(line => ({ ...line, lineTotal: line.product.price * line.qty }));

export const getCouponCode = () => {
  const code = load(KEYS.coupon, null);
  return typeof code === 'string' && COUPONS[code] ? code : null;
};

export function applyCoupon(input) {
  const code = String(input).trim().toUpperCase();
  if (!code) return { ok: false, message: 'اكتبي كود الخصم أولاً.' };
  if (!COUPONS[code]) return { ok: false, message: 'كود الخصم غير صحيح.' };
  save(KEYS.coupon, code);
  document.dispatchEvent(new CustomEvent('cart:change'));
  return { ok: true, code, message: `تم تطبيق الكود ${code} (${COUPONS[code].label}).` };
}

export function removeCoupon() {
  remove(KEYS.coupon);
  document.dispatchEvent(new CustomEvent('cart:change'));
}

const round2 = n => Math.round(n * 100) / 100;

export function calcTotals(lines, couponCode = getCouponCode()) {
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const coupon = couponCode ? COUPONS[couponCode] : null;

  let discount = 0;
  if (coupon?.type === 'percent') discount = round2(subtotal * coupon.value / 100);
  if (coupon?.type === 'fixed') discount = Math.min(coupon.value, subtotal);

  const afterDiscount = subtotal - discount;
  const freeShipping = coupon?.type === 'shipping' || afterDiscount >= SHIPPING.freeOver;
  const shipping = lines.length === 0 || freeShipping ? 0 : SHIPPING.flat;

  return {
    count: lines.reduce((n, l) => n + l.qty, 0),
    subtotal, discount, shipping,
    total: round2(afterDiscount + shipping),
    couponCode: coupon ? couponCode : null,
    amountToFreeShipping: freeShipping ? 0 : round2(SHIPPING.freeOver - afterDiscount)
  };
}

window.addEventListener('storage', e => {
  if (e.key === KEYS.cart) {
    cart = clean(load(KEYS.cart, []));
    document.dispatchEvent(new CustomEvent('cart:change'));
  }
});
