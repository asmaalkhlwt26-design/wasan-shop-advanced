(function(){
'use strict';
const __mods={};
__mods["config.js"] = (function(){
const SHOP = {
  name: 'وسن',
  whatsapp: '972593646505',
  instagram: 'wasan.gaza',
  currency: '₪'
};

const CATEGORIES = [
  { id: 'baby',  label: 'مواليد', image: 'images/hero-baby-panda.jpg' },
  { id: 'kids',  label: 'أطفال',  image: 'images/kids-pink-bow-set.jpg' },
  { id: 'women', label: 'حريمي',  image: 'images/hero-women-knit-set.jpg' }
];

const API = {
  products: 'data/products.json',
  delay: 500
};

const KEYS = {
  cart: 'wasan_cart_v2',
  coupon: 'wasan_coupon_v2',
  wishlist: 'wasan_wishlist_v2',
  users: 'wasan_users_v2',
  session: 'wasan_session_v2',
  orders: 'wasan_orders_v2'
};

const MAX_QTY = 20;

const SHIPPING = { flat: 20, freeOver: 250 };

const COUPONS = {
  WASAN10:  { type: 'percent',  value: 10, label: 'خصم 10%' },
  SAVE20:   { type: 'fixed',    value: 20, label: 'خصم 20 ₪' },
  FREESHIP: { type: 'shipping', value: 0,  label: 'شحن مجاني' }
};

const GOVERNORATES = ['شمال غزة', 'غزة', 'الوسطى', 'خان يونس', 'رفح'];

const PAYMENT_METHODS = [
  { id: 'cod',  label: 'الدفع عند الاستلام', hint: 'تدفعين للمندوب عند وصول الطلب.' },
  { id: 'bank', label: 'تحويل بنكي (تجريبي)', hint: 'خيار تجريبي: لا يتم أي تحويل فعلي.' },
  { id: 'card', label: 'بطاقة إلكترونية (تجريبي)', hint: 'خيار تجريبي: لا تُدخلي أي بيانات بطاقة.' }
];

return {SHOP, CATEGORIES, API, KEYS, MAX_QTY, SHIPPING, COUPONS, GOVERNORATES, PAYMENT_METHODS};
})();
__mods["modules/utils.js"] = (function(){
const {SHOP} = __mods["config.js"];
const formatPrice = n => `${Number(n).toLocaleString('en')} ${SHOP.currency}`;

const waLink = text => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;

const toLatinDigits = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const normalize = text => String(text)
  .toLowerCase()
  .replace(/[ً-ْـ]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .trim();

const debounce = (fn, ms = 200) => {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
};

const getParam = name => new URLSearchParams(location.search).get(name);

const safeNext = value => /^[a-z0-9-]+\.html(\?[\w=&%-]*)?$/i.test(value || '') ? value : 'index.html';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

return {formatPrice, waLink, toLatinDigits, esc, normalize, debounce, getParam, safeNext, wait};
})();
__mods["modules/api.js"] = (function(){
const {API} = __mods["config.js"];
const {wait} = __mods["modules/utils.js"];
let cache = null;

const shouldFail = () => new URLSearchParams(location.search).has('simulateError');

async function fetchJSON(url) {

  if (location.protocol === 'file:' && window.WASAN_PRODUCTS_DATA) return window.WASAN_PRODUCTS_DATA;
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`تعذّر تحميل البيانات (${response.status})`);
  return response.json();
}

async function fetchProducts() {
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

const findById = (products, id) => products.find(p => p.id === id);

return {fetchJSON, fetchProducts, findById};
})();
__mods["modules/storage.js"] = (function(){
const memory = new Map();

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return memory.has(key) ? memory.get(key) : fallback;
  }
}

function save(key, value) {
  memory.set(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

function remove(key) {
  memory.delete(key);
  try { localStorage.removeItem(key); } catch (error) {  }
}

return {load, save, remove};
})();
__mods["modules/cart.js"] = (function(){
const {KEYS, MAX_QTY, SHIPPING, COUPONS} = __mods["config.js"];
const {load, save, remove} = __mods["modules/storage.js"];
const clean = raw => Array.isArray(raw)
  ? raw.filter(i => i && typeof i.id === 'string' && i.size && i.qty > 0)
      .map(i => ({ id: i.id, size: String(i.size), qty: Math.min(MAX_QTY, Math.floor(i.qty)) }))
  : [];

let cart = clean(load(KEYS.cart, []));

const commit = () => {
  save(KEYS.cart, cart);
  document.dispatchEvent(new CustomEvent('cart:change'));
};

const getCart = () => cart.map(item => ({ ...item }));
const cartCount = () => cart.reduce((n, i) => n + i.qty, 0);

function addToCart(product, size = product.sizes[0], qty = 1) {
  const existing = cart.find(i => i.id === product.id && i.size === size);
  if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + qty);
  else cart.push({ id: product.id, size, qty: Math.min(MAX_QTY, qty) });
  commit();
}

function removeFromCart(id, size) {
  cart = cart.filter(i => !(i.id === id && i.size === size));
  commit();
}

function changeQty(id, size, delta) {
  const item = cart.find(i => i.id === id && i.size === size);
  if (!item) return;
  item.qty = Math.max(1, Math.min(MAX_QTY, item.qty + delta));
  commit();
}

function clearCart() { cart = []; commit(); }

const cartLines = products => cart
  .map(item => ({ ...item, product: products.find(p => p.id === item.id) }))
  .filter(line => line.product)
  .map(line => ({ ...line, lineTotal: line.product.price * line.qty }));

const getCouponCode = () => {
  const code = load(KEYS.coupon, null);
  return typeof code === 'string' && COUPONS[code] ? code : null;
};

function applyCoupon(input) {
  const code = String(input).trim().toUpperCase();
  if (!code) return { ok: false, message: 'اكتبي كود الخصم أولاً.' };
  if (!COUPONS[code]) return { ok: false, message: 'كود الخصم غير صحيح.' };
  save(KEYS.coupon, code);
  document.dispatchEvent(new CustomEvent('cart:change'));
  return { ok: true, code, message: `تم تطبيق الكود ${code} (${COUPONS[code].label}).` };
}

function removeCoupon() {
  remove(KEYS.coupon);
  document.dispatchEvent(new CustomEvent('cart:change'));
}

const round2 = n => Math.round(n * 100) / 100;

function calcTotals(lines, couponCode = getCouponCode()) {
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

return {getCart, cartCount, addToCart, removeFromCart, changeQty, clearCart, cartLines, getCouponCode, applyCoupon, removeCoupon, calcTotals};
})();
__mods["modules/auth.js"] = (function(){
const {KEYS} = __mods["config.js"];
const {load, save, remove} = __mods["modules/storage.js"];
const emit = () => document.dispatchEvent(new CustomEvent('auth:change'));
const normEmail = email => email.trim().toLowerCase();

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  return [...data].reduce((h, b) => (h * 31 + b) >>> 0, 7).toString(16);
}

const makeSalt = () => [...crypto.getRandomValues(new Uint8Array(8))]
  .map(b => b.toString(16).padStart(2, '0')).join('');

const getUsers = () => {
  const users = load(KEYS.users, []);
  return Array.isArray(users) ? users : [];
};

const currentUser = () => {
  const s = load(KEYS.session, null);
  return s && s.id && s.name ? s : null;
};
const isLoggedIn = () => currentUser() !== null;

async function register({ name, email, phone, password }) {
  try {
    const users = getUsers();
    const mail = normEmail(email);
    if (users.some(u => u.email === mail)) {
      return { ok: false, error: 'هذا البريد مسجّل مسبقاً. جرّبي تسجيل الدخول.' };
    }
    const salt = makeSalt();
    const user = {
      id: `u${Date.now().toString(36)}`,
      name: name.trim(), email: mail, phone: phone.trim(),
      salt, passHash: await hashPassword(password, salt),
      createdAt: new Date().toISOString()
    };
    if (!save(KEYS.users, [...users, user])) {
      return { ok: false, error: 'تعذّر حفظ الحساب: التخزين في المتصفح غير متاح.' };
    }
    startSession(user);
    return { ok: true, user: currentUser() };
  } catch (error) {
    return { ok: false, error: 'حدث خطأ غير متوقع أثناء إنشاء الحساب.' };
  }
}

async function login(email, password) {
  try {
    const user = getUsers().find(u => u.email === normEmail(email));

    const bad = { ok: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
    if (!user) return bad;
    if (await hashPassword(password, user.salt) !== user.passHash) return bad;
    startSession(user);
    return { ok: true, user: currentUser() };
  } catch (error) {
    return { ok: false, error: 'حدث خطأ غير متوقع أثناء تسجيل الدخول.' };
  }
}

function startSession(user) {
  save(KEYS.session, { id: user.id, name: user.name, email: user.email, phone: user.phone });
  emit();
}

function logout() {
  remove(KEYS.session);
  emit();
}

return {currentUser, isLoggedIn, register, login, logout};
})();
__mods["modules/wishlist.js"] = (function(){
const {KEYS} = __mods["config.js"];
const {load, save} = __mods["modules/storage.js"];
const read = () => {
  const ids = load(KEYS.wishlist, []);
  return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
};

let ids = read();
const commit = () => {
  save(KEYS.wishlist, ids);
  document.dispatchEvent(new CustomEvent('wishlist:change'));
};

const getWishlist = () => [...ids];
const isWished = id => ids.includes(id);
const wishCount = () => ids.length;

function toggleWish(id) {
  const added = !ids.includes(id);
  ids = added ? [...ids, id] : ids.filter(x => x !== id);
  commit();
  return added;
}

function clearWishlist() { ids = []; commit(); }

window.addEventListener('storage', e => {
  if (e.key === KEYS.wishlist) {
    ids = read();
    document.dispatchEvent(new CustomEvent('wishlist:change'));
  }
});

return {getWishlist, isWished, wishCount, toggleWish, clearWishlist};
})();
__mods["modules/ui.js"] = (function(){
const {SHOP, CATEGORIES} = __mods["config.js"];
const {esc, formatPrice, waLink} = __mods["modules/utils.js"];
const {cartCount, addToCart} = __mods["modules/cart.js"];
const {isWished, toggleWish, wishCount} = __mods["modules/wishlist.js"];
const {currentUser, logout} = __mods["modules/auth.js"];
const catLabel = id => CATEGORIES.find(c => c.id === id)?.label ?? '';

const priceHtml = p => p.oldPrice
  ? `<span>${formatPrice(p.price)}</span> <s class="old-price">${formatPrice(p.oldPrice)}</s>`
  : formatPrice(p.price);

const svg = (body, size = 20) => `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICONS = {
  pin:   svg('<path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"/>'),
  wa:    svg('<path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5z"/><path d="M9 8.8c.3 2.6 2.4 4.9 5.3 5.9l1.2-1.3-1.9-1-.8.7a4.3 4.3 0 0 1-2-2l.7-.8-1-1.9z"/>'),
  ig:    svg('<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".6"/>'),
  cart:  svg('<path d="M3 4h2.2l2.1 10.2a1.6 1.6 0 0 0 1.6 1.3h7.6a1.6 1.6 0 0 0 1.6-1.2L20 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="16.5" cy="19.5" r="1.3"/>', 24),
  heart: svg('<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>', 24),
  alert: svg('<path d="M12 3.5 2.8 19.5h18.4L12 3.5z"/><path d="M12 10v4.5M12 17.2v.1"/>', 56),
  check: svg('<circle cx="12" cy="12" r="9.5"/><path d="m7.8 12.4 2.7 2.7 5.7-6"/>', 64)
};

const NAV = [
  { href: 'index.html',    label: 'الرئيسية', page: 'home' },
  { href: 'products.html', label: 'المنتجات', page: 'products' },
  { href: 'contact.html',  label: 'تواصل معنا', page: 'contact' }
];

function renderHeader() {
  const current = document.body.dataset.page;
  const user = currentUser();
  const link = n => `<a href="${n.href}"${n.page === current ? ' class="active" aria-current="page"' : ''}>${n.label}</a>`;
  const auth = user
    ? `<span class="nav-user">مرحباً، <strong>${esc(user.name.split(/\s+/)[0])}</strong></span>
       <button type="button" class="nav-btn" id="logoutBtn">تسجيل الخروج</button>`
    : link({ href: 'login.html', label: 'تسجيل الدخول', page: 'login' }) +
      link({ href: 'register.html', label: 'حساب جديد', page: 'register' });

  document.getElementById('site-header').innerHTML = `
    <header class="navbar">
      <div class="container nav-inner">
        <a href="index.html" class="logo" aria-label="وسن، الصفحة الرئيسية">
          <img src="images/logo-emblem-dark.png" alt="وسن" width="570" height="490">
          <span class="logo-word" aria-hidden="true"><span class="l1">wasan.gaza</span><span class="l2">store</span></span>
        </a>
        <nav id="navLinks" class="nav-links" aria-label="التنقل الرئيسي">
          ${NAV.map(link).join('')}
          <span class="nav-auth">${auth}</span>
        </nav>
        <a href="wishlist.html" class="cart-link${current === 'wishlist' ? ' active' : ''}" aria-label="المفضلة">
          ${ICONS.heart}<span class="cart-count" id="wishCount" hidden>0</span>
        </a>
        <a href="cart.html" class="cart-link${current === 'cart' ? ' active' : ''}" aria-label="سلة التسوق">
          ${ICONS.cart}<span class="cart-count" id="cartCount" hidden>0</span>
        </a>
        <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="navLinks" aria-label="فتح القائمة"><span></span><span></span><span></span></button>
      </div>
    </header>`;

  const menuBtn = document.getElementById('menuBtn');
  const navLinks = document.getElementById('navLinks');
  const setMenu = open => {
    navLinks.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    logout();
    sessionStorage.setItem('flash', 'تم تسجيل الخروج بنجاح.');
    location.href = 'index.html';
  });
}

function renderFooter() {
  document.getElementById('site-footer').innerHTML = `
    <footer class="footer">
      <div class="container footer-grid">
        <div class="footer-brand">
          <img src="images/logo-full.png" alt="شعار وسن" width="300" height="300">
        </div>
        <nav aria-label="روابط التذييل">
          <h3>روابط سريعة</h3>
          <ul>
            <li><a href="index.html">الرئيسية</a></li>
            <li><a href="products.html">المنتجات</a></li>
            <li><a href="wishlist.html">المفضلة</a></li>
            <li><a href="cart.html">سلة التسوق</a></li>
            <li><a href="contact.html">تواصل معنا</a></li>
          </ul>
        </nav>
        <div>
          <h3>تواصل</h3>
          <ul class="footer-contact">
            <li class="f-item">${ICONS.pin}<span>غزة، فلسطين</span></li>
            <li class="f-item">${ICONS.globe}<span>البيع أونلاين فقط</span></li>
            <li class="f-item">${ICONS.wa}<a href="${waLink('مرحباً وسن')}" target="_blank" rel="noopener">واتساب: <bdi dir="ltr">+972 59 364 6505</bdi></a></li>
            <li class="f-item">${ICONS.ig}<a href="https://www.instagram.com/${SHOP.instagram}/" target="_blank" rel="noopener">@${SHOP.instagram}</a></li>
          </ul>
        </div>
      </div>
      <p class="copy">© ${new Date().getFullYear()} وسن. جميع الحقوق محفوظة.</p>
    </footer>`;
}

function updateBadges() {
  [['cartCount', cartCount()], ['wishCount', wishCount()]].forEach(([id, n]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = n;
    el.hidden = n === 0;
  });
}

let toastTimer;
function showToast(message, { type = 'info', link } = {}) {
  let box = document.getElementById('toast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast';
    box.setAttribute('aria-live', 'polite');
    document.body.appendChild(box);
  }
  box.className = `toast toast--${type}`;
  box.setAttribute('role', type === 'error' ? 'alert' : 'status');
  box.innerHTML = `<span>${esc(message)}</span>` + (link ? `<a href="${link.href}">${esc(link.label)}</a>` : '');
  void box.offsetWidth;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 3400);
}

const loadingBlock = (text = 'جارٍ التحميل…') => `
  <div class="state state-loading" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span><p>${esc(text)}</p>
  </div>`;

const skeletonGrid = (n = 8) => `
  <ul class="products" aria-hidden="true">
    ${Array.from({ length: n }, () => '<li class="product"><div class="skeleton sk-img"></div><div class="skeleton sk-line"></div><div class="skeleton sk-line short"></div></li>').join('')}
  </ul>
  <p class="sr-only" role="status">جارٍ تحميل المنتجات…</p>`;

const errorBlock = (message, retryLabel = 'إعادة المحاولة') => `
  <div class="empty state-error" role="alert">
    ${ICONS.alert}
    <h2>حدثت مشكلة</h2>
    <p>${esc(message)}</p>
    <button class="btn" type="button" data-retry>${esc(retryLabel)}</button>
  </div>`;

const bigIcon = svgText => svgText.replace('width="24" height="24"', 'width="64" height="64"');

const emptyBlock = ({ icon = bigIcon(ICONS.cart), title, text, href, action }) => `
  <div class="empty">
    ${icon}
    <h2>${esc(title)}</h2>
    <p>${esc(text)}</p>
    ${href ? `<a class="btn" href="${href}">${esc(action)}</a>` : ''}
  </div>`;

const crumbs = items => `
  <nav class="crumbs" aria-label="مسار الصفحة">
    ${items.map((it, i) => i === items.length - 1
      ? `<span aria-current="page">${esc(it.label)}</span>`
      : `<a href="${it.href}">${esc(it.label)}</a> <span aria-hidden="true">›</span>`).join(' ')}
  </nav>`;

function productCard(p) {
  const wished = isWished(p.id);
  return `
    <li class="product">
      <div class="product-media-wrap">
        <a class="product-media" href="product.html?id=${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}">
          <img src="${p.image}" alt="${esc(p.alt)}" width="356" height="415" loading="lazy">
        </a>
        <button class="wish-btn" type="button" data-wish="${esc(p.id)}" aria-pressed="${wished}"
                aria-label="${wished ? 'إزالة' : 'إضافة'} «${esc(p.name)}» ${wished ? 'من' : 'إلى'} المفضلة">
          ${ICONS.heart}
        </button>
      </div>
      <div class="product-info">
        <span class="p-cat">${catLabel(p.cat)}</span>
        <h3 class="p-name"><a href="product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>
        <span class="p-price">${priceHtml(p)}</span>
      </div>
      <button class="btn btn-add" type="button" data-add="${esc(p.id)}">أضف للسلة</button>
    </li>`;
}

function syncWishButtons() {
  document.querySelectorAll('[data-wish]').forEach(btn => {
    const on = isWished(btn.dataset.wish);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(/^(إزالة|إضافة)/, on ? 'إزالة' : 'إضافة')
      .replace(/(من|إلى) المفضلة$/, `${on ? 'من' : 'إلى'} المفضلة`));
  });
}

function bindProductActions(getProducts) {
  document.addEventListener('click', event => {
    const addBtn = event.target.closest('[data-add]');
    const wishBtn = event.target.closest('[data-wish]');
    if (!addBtn && !wishBtn) return;
    const id = (addBtn || wishBtn).dataset[addBtn ? 'add' : 'wish'];
    const product = getProducts().find(p => p.id === id);
    if (!product) return;

    if (addBtn) {
      addToCart(product);
      showToast(`تمت إضافة «${product.name}» إلى السلة (المقاس: ${product.sizes[0]})`,
        { type: 'success', link: { href: 'cart.html', label: 'عرض السلة' } });
    } else {
      const added = toggleWish(id);
      showToast(added ? `أُضيف «${product.name}» إلى المفضلة` : `أُزيل «${product.name}» من المفضلة`,
        { type: 'success', link: added ? { href: 'wishlist.html', label: 'عرض المفضلة' } : undefined });
    }
  });
}

function initLayout() {
  renderHeader();
  renderFooter();
  updateBadges();
  document.addEventListener('cart:change', updateBadges);
  document.addEventListener('wishlist:change', () => { updateBadges(); syncWishButtons(); });
  document.addEventListener('auth:change', () => { renderHeader(); updateBadges(); });

  const flash = sessionStorage.getItem('flash');
  if (flash) { sessionStorage.removeItem('flash'); showToast(flash, { type: 'success' }); }
}

return {catLabel, priceHtml, ICONS, showToast, loadingBlock, skeletonGrid, errorBlock, bigIcon, emptyBlock, crumbs, productCard, syncWishButtons, bindProductActions, initLayout};
})();
__mods["pages/cart.js"] = (function(){
const {SHIPPING, COUPONS, MAX_QTY} = __mods["config.js"];
const {fetchProducts} = __mods["modules/api.js"];
const {esc, formatPrice} = __mods["modules/utils.js"];
const {getCart, cartLines, calcTotals, changeQty, removeFromCart, clearCart, applyCoupon, removeCoupon, getCouponCode} = __mods["modules/cart.js"];
const {isLoggedIn} = __mods["modules/auth.js"];
const {initLayout, loadingBlock, errorBlock, emptyBlock, showToast} = __mods["modules/ui.js"];
initLayout();

const root = document.getElementById('cartRoot');
let products = [];
let confirmClear = false;
let couponMsg = null;

function lineHtml({ id, size, qty, product: p, lineTotal }) {
  const key = `data-id="${esc(id)}" data-size="${esc(size)}"`;
  return `
    <li class="cart-item">
      <a href="product.html?id=${encodeURIComponent(p.id)}" class="ci-img"><img src="${p.image}" alt="${esc(p.alt)}" width="120" height="140"></a>
      <div class="ci-main">
        <h3><a href="product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>
        <p class="ci-meta">المقاس: ${esc(size)} · ${formatPrice(p.price)} للقطعة</p>
        <div class="ci-actions">
          <div class="qty" role="group" aria-label="كمية ${esc(p.name)}">
            <button type="button" data-act="minus" ${key} aria-label="تقليل الكمية"${qty <= 1 ? ' disabled' : ''}>−</button>
            <output>${qty}</output>
            <button type="button" data-act="plus" ${key} aria-label="زيادة الكمية"${qty >= MAX_QTY ? ' disabled' : ''}>+</button>
          </div>
          <button type="button" class="link-btn" data-act="remove" ${key}>حذف</button>
        </div>
      </div>
      <p class="ci-total">${formatPrice(lineTotal)}</p>
    </li>`;
}

function summaryHtml(t) {
  const code = t.couponCode;
  const shipText = t.shipping === 0 ? '<span class="free">مجاني</span>' : formatPrice(t.shipping);
  const shipNote = t.amountToFreeShipping > 0
    ? `<p class="ship-note">أضيفي ${formatPrice(t.amountToFreeShipping)} للحصول على شحن مجاني (من ${formatPrice(SHIPPING.freeOver)}).</p>`
    : (code && COUPONS[code].type === 'shipping' ? '' : '<p class="ship-note ok-note">حصلتِ على شحن مجاني 🎉</p>');
  return `
    <aside class="summary" aria-label="ملخص الطلب">
      <h2>ملخص الطلب</h2>

      <form class="coupon" id="couponForm" novalidate>
        <label for="couponInput">كود الخصم</label>
        <div class="coupon-row">
          <input id="couponInput" type="text" placeholder="مثال: WASAN10" autocomplete="off" dir="ltr"${code ? ` value="${esc(code)}" readonly` : ''}>
          ${code
            ? '<button class="btn btn-outline" type="button" data-act="remove-coupon">إزالة</button>'
            : '<button class="btn" type="submit">تطبيق</button>'}
        </div>
        <p class="coupon-msg ${couponMsg ? (couponMsg.ok ? 'ok' : 'err') : ''}" role="status">${couponMsg ? esc(couponMsg.text) : ''}</p>
        ${code ? '' : '<p class="hint">أكواد تجريبية: WASAN10 · SAVE20 · FREESHIP</p>'}
      </form>

      <dl>
        <div><dt>عدد القطع</dt><dd>${t.count}</dd></div>
        <div><dt>المجموع</dt><dd>${formatPrice(t.subtotal)}</dd></div>
        ${t.discount > 0 ? `<div class="disc"><dt>الخصم (${esc(code)})</dt><dd>− ${formatPrice(t.discount)}</dd></div>` : ''}
        <div><dt>الشحن</dt><dd>${shipText}</dd></div>
        <div class="total"><dt>الإجمالي</dt><dd id="grandTotal">${formatPrice(t.total)}</dd></div>
      </dl>
      ${shipNote}
      <a class="btn btn-big" href="checkout.html" id="checkoutBtn">إتمام الطلب</a>
      ${isLoggedIn() ? '' : '<p class="hint">ستحتاجين إلى تسجيل الدخول لإتمام الطلب.</p>'}
      <button type="button" class="link-btn clear" data-act="clear">${confirmClear ? 'اضغطي مرة ثانية لتأكيد الإفراغ' : 'إفراغ السلة'}</button>
      <a class="continue" href="products.html">متابعة التسوق</a>
    </aside>`;
}

function render() {
  const lines = cartLines(products);
  if (lines.length === 0) {
    confirmClear = false;
    root.innerHTML = emptyBlock({
      title: 'سلتك فارغة',
      text: 'لم تضيفي أي قطعة بعد. تصفّحي المجموعة واختاري ما يعجبك.',
      href: 'products.html', action: 'ابدئي التسوق'
    });
    return;
  }
  root.innerHTML = `
    <div class="cart-grid">
      <ul class="cart-list">${lines.map(lineHtml).join('')}</ul>
      ${summaryHtml(calcTotals(lines))}
    </div>`;
}

root.addEventListener('click', event => {
  const btn = event.target.closest('[data-act]');
  if (!btn) return;
  const { act, id, size } = btn.dataset;
  if (act === 'plus') changeQty(id, size, 1);
  else if (act === 'minus') changeQty(id, size, -1);
  else if (act === 'remove') {
    const name = products.find(p => p.id === id)?.name ?? 'المنتج';
    removeFromCart(id, size);
    showToast(`تم حذف «${name}» من السلة`, { type: 'success' });
  } else if (act === 'remove-coupon') {
    removeCoupon();
    couponMsg = null;
    showToast('تمت إزالة كود الخصم', { type: 'info' });
  } else if (act === 'clear') {
    if (!confirmClear) { confirmClear = true; render(); return; }
    confirmClear = false;
    clearCart();
    removeCoupon();
    couponMsg = null;
    showToast('تم إفراغ السلة', { type: 'success' });
  }
});

root.addEventListener('submit', event => {
  if (event.target.id !== 'couponForm') return;
  event.preventDefault();
  const result = applyCoupon(root.querySelector('#couponInput').value);
  couponMsg = { ok: result.ok, text: result.message };
  if (result.ok) showToast(result.message, { type: 'success' });
  else { render(); root.querySelector('#couponInput').focus(); showToast(result.message, { type: 'error' }); }
});

document.addEventListener('cart:change', () => { if (products.length) render(); });

async function load() {
  root.innerHTML = loadingBlock('جارٍ تحميل السلة…');
  try {
    products = await fetchProducts();
    render();
  } catch (error) {
    root.innerHTML = errorBlock(error.message);
    root.querySelector('[data-retry]').addEventListener('click', load);
  }
}
load();

return {};
})();
})();
