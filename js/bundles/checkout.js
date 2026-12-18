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
__mods["modules/validators.js"] = (function(){
const {toLatinDigits} = __mods["modules/utils.js"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:(?:\+|00)?97[02]|0)5\d{8}$/;

const rules = {
  name(v) {
    v = v.trim();
    if (!v) return 'اكتبي اسمك.';
    if (v.length < 3) return 'الاسم قصير، اكتبي ٣ أحرف على الأقل.';
    return '';
  },
  email(v) {
    v = v.trim();
    if (!v) return 'اكتبي بريدك الإلكتروني.';
    if (!EMAIL_RE.test(v)) return 'البريد الإلكتروني غير صحيح. مثال: name@example.com';
    return '';
  },
  phone(v) {
    v = toLatinDigits(v).replace(/[\s\-()]/g, '');
    if (!v) return 'اكتبي رقم جوالك.';
    if (!PHONE_RE.test(v)) return 'الرقم غير صحيح. مثال: 0593646505';
    return '';
  },
  password(v) {
    if (!v) return 'اكتبي كلمة المرور.';
    if (v.length < 8) return 'كلمة المرور قصيرة، اكتبي ٨ خانات على الأقل.';
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'يجب أن تحتوي على حروف إنجليزية وأرقام.';
    return '';
  },
  confirm(v, form) {
    if (!v) return 'أعيدي كتابة كلمة المرور.';
    if (v !== form.elements.password.value) return 'كلمتا المرور غير متطابقتين.';
    return '';
  },
  loginPassword(v) { return v ? '' : 'اكتبي كلمة المرور.'; },
  message(v) {
    v = v.trim();
    if (!v) return 'اكتبي رسالتك.';
    if (v.length < 10) return 'الرسالة قصيرة، اكتبي ١٠ أحرف على الأقل.';
    return '';
  },
  governorate(v) { return v ? '' : 'اختاري المحافظة.'; },
  area(v) { return v.trim().length >= 2 ? '' : 'اكتبي المنطقة أو الحي.'; },
  street(v) { return v.trim().length >= 5 ? '' : 'اكتبي عنواناً تفصيلياً (٥ أحرف على الأقل).'; }
};

const ruleOf = field => rules[field.dataset.rule || field.name];

function validateField(field, form) {
  const rule = ruleOf(field);
  if (!rule) return true;
  const error = rule(field.value, form);
  const out = document.getElementById(`${field.name}Err`);
  if (out) out.textContent = error;
  field.classList.toggle('is-invalid', Boolean(error));
  field.setAttribute('aria-invalid', String(Boolean(error)));
  return !error;
}

function bindForm(form, onValid) {
  const fields = [...form.querySelectorAll('input, textarea, select')].filter(ruleOf);
  fields.forEach(f => {
    f.addEventListener('blur', () => validateField(f, form));
    f.addEventListener('input', () => { if (f.classList.contains('is-invalid')) validateField(f, form); });
    f.addEventListener('change', () => { if (f.classList.contains('is-invalid')) validateField(f, form); });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const results = fields.map(f => validateField(f, form));
    if (!results.every(Boolean)) { fields[results.indexOf(false)].focus(); return; }
    onValid(Object.fromEntries(new FormData(form)));
  });
  return fields;
}

return {rules, validateField, bindForm};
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
__mods["pages/checkout.js"] = (function(){
const {GOVERNORATES, PAYMENT_METHODS} = __mods["config.js"];
const {fetchProducts} = __mods["modules/api.js"];
const {esc, formatPrice, getParam, waLink, toLatinDigits} = __mods["modules/utils.js"];
const {bindForm} = __mods["modules/validators.js"];
const {currentUser} = __mods["modules/auth.js"];
const {cartLines, calcTotals, clearCart, removeCoupon} = __mods["modules/cart.js"];
const {load, save} = __mods["modules/storage.js"];
const {KEYS} = __mods["config.js"];
const {initLayout, loadingBlock, errorBlock, emptyBlock, showToast, crumbs, ICONS} = __mods["modules/ui.js"];
initLayout();

const root = document.getElementById('checkoutRoot');
const user = currentUser();

if (!user) location.replace('login.html?next=checkout.html&reason=checkout');

let products = [];
let draft = null;

const getOrders = () => {
  const orders = load(KEYS.orders, []);
  return Array.isArray(orders) ? orders : [];
};
const paymentOf = id => PAYMENT_METHODS.find(m => m.id === id) ?? PAYMENT_METHODS[0];

const steps = current => `
  <ol class="steps" aria-label="مراحل إتمام الطلب">
    ${['البيانات', 'المراجعة', 'تم الطلب'].map((label, i) =>
      `<li class="${i + 1 === current ? 'current' : i + 1 < current ? 'done' : ''}"${i + 1 === current ? ' aria-current="step"' : ''}><span>${i + 1}</span>${label}</li>`).join('')}
  </ol>`;

function summaryHtml(lines, t) {
  return `
    <aside class="summary" aria-label="ملخص الطلب">
      <h2>ملخص الطلب</h2>
      <ul class="mini-lines">
        ${lines.map(l => `
          <li><img src="${l.product.image}" alt="" width="48" height="56">
            <span>${esc(l.product.name)}<small>${esc(l.size)} × ${l.qty}</small></span>
            <b>${formatPrice(l.lineTotal)}</b></li>`).join('')}
      </ul>
      <dl>
        <div><dt>المجموع</dt><dd>${formatPrice(t.subtotal)}</dd></div>
        ${t.discount > 0 ? `<div class="disc"><dt>الخصم (${esc(t.couponCode)})</dt><dd>− ${formatPrice(t.discount)}</dd></div>` : ''}
        <div><dt>الشحن</dt><dd>${t.shipping === 0 ? '<span class="free">مجاني</span>' : formatPrice(t.shipping)}</dd></div>
        <div class="total"><dt>الإجمالي</dt><dd>${formatPrice(t.total)}</dd></div>
      </dl>
      <a class="continue" href="cart.html">تعديل السلة</a>
    </aside>`;
}

function renderForm(lines, totals) {
  const d = draft ?? { name: user.name, phone: user.phone ?? '', email: user.email, governorate: '', area: '', street: '', notes: '', payment: 'cod' };
  root.innerHTML = `
    ${crumbs([{ href: 'index.html', label: 'الرئيسية' }, { href: 'cart.html', label: 'السلة' }, { label: 'إتمام الطلب' }])}
    ${steps(1)}
    <div class="cart-grid">
      <form class="form" id="checkoutForm" novalidate>
        <fieldset>
          <legend>١. بيانات العميل</legend>
          <div class="field"><label for="name">الاسم الكامل</label>
            <input id="name" name="name" autocomplete="name" value="${esc(d.name)}" aria-describedby="nameErr">
            <p class="err" id="nameErr" role="alert"></p></div>
          <div class="field-row">
            <div class="field"><label for="phone">رقم الجوال</label>
              <input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="0593646505" value="${esc(d.phone)}" aria-describedby="phoneErr">
              <p class="err" id="phoneErr" role="alert"></p></div>
            <div class="field"><label for="email">البريد الإلكتروني</label>
              <input id="email" name="email" type="email" autocomplete="email" dir="ltr" value="${esc(d.email)}" aria-describedby="emailErr">
              <p class="err" id="emailErr" role="alert"></p></div>
          </div>
        </fieldset>

        <fieldset>
          <legend>٢. عنوان التوصيل</legend>
          <div class="field-row">
            <div class="field"><label for="governorate">المحافظة</label>
              <select id="governorate" name="governorate" aria-describedby="governorateErr">
                <option value="">اختاري المحافظة</option>
                ${GOVERNORATES.map(g => `<option${g === d.governorate ? ' selected' : ''}>${g}</option>`).join('')}
              </select>
              <p class="err" id="governorateErr" role="alert"></p></div>
            <div class="field"><label for="area">المنطقة / الحي</label>
              <input id="area" name="area" autocomplete="address-level2" value="${esc(d.area)}" aria-describedby="areaErr">
              <p class="err" id="areaErr" role="alert"></p></div>
          </div>
          <div class="field"><label for="street">العنوان التفصيلي</label>
            <input id="street" name="street" autocomplete="street-address" placeholder="الشارع، أقرب معلم، رقم المبنى" value="${esc(d.street)}" aria-describedby="streetErr">
            <p class="err" id="streetErr" role="alert"></p></div>
          <div class="field"><label for="notes">ملاحظات للتوصيل (اختياري)</label>
            <textarea id="notes" name="notes" rows="2">${esc(d.notes)}</textarea></div>
        </fieldset>

        <fieldset>
          <legend>٣. طريقة الدفع</legend>
          <p class="demo-note">طرق الدفع هنا تجريبية فقط: لا يتم أي دفع حقيقي ولا نطلب بيانات بطاقة.</p>
          <div class="pay-options">
            ${PAYMENT_METHODS.map(m => `
              <label class="pay-option">
                <input type="radio" name="payment" value="${m.id}"${m.id === d.payment ? ' checked' : ''}>
                <span><b>${m.label}</b><small>${m.hint}</small></span>
              </label>`).join('')}
          </div>
        </fieldset>

        <button class="btn btn-big" type="submit">مراجعة الطلب</button>
      </form>
      ${summaryHtml(lines, totals)}
    </div>`;

  const form = document.getElementById('checkoutForm');
  bindForm(form, data => {
    draft = { ...data, phone: toLatinDigits(data.phone).trim() };
    renderReview(lines, totals);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function renderReview(lines, totals) {
  const pay = paymentOf(draft.payment);
  root.innerHTML = `
    ${crumbs([{ href: 'index.html', label: 'الرئيسية' }, { href: 'cart.html', label: 'السلة' }, { label: 'مراجعة الطلب' }])}
    ${steps(2)}
    <div class="cart-grid">
      <div class="review">
        <section class="review-card">
          <h2>بيانات العميل</h2>
          <p>${esc(draft.name)}<br><bdi dir="ltr">${esc(draft.phone)}</bdi><br><bdi dir="ltr">${esc(draft.email)}</bdi></p>
        </section>
        <section class="review-card">
          <h2>عنوان التوصيل</h2>
          <p>${esc(draft.governorate)} – ${esc(draft.area)}<br>${esc(draft.street)}${draft.notes.trim() ? `<br><small>ملاحظات: ${esc(draft.notes.trim())}</small>` : ''}</p>
        </section>
        <section class="review-card">
          <h2>طريقة الدفع</h2>
          <p>${esc(pay.label)}<br><small>${esc(pay.hint)}</small></p>
        </section>
        <div class="review-actions">
          <button class="btn btn-outline" type="button" id="editBtn">تعديل البيانات</button>
          <button class="btn btn-big" type="button" id="confirmBtn">تأكيد الطلب</button>
        </div>
      </div>
      ${summaryHtml(lines, totals)}
    </div>`;

  document.getElementById('editBtn').addEventListener('click', () => renderForm(lines, totals));
  document.getElementById('confirmBtn').addEventListener('click', event => confirmOrder(event.currentTarget, lines, totals));
}

async function confirmOrder(button, lines, totals) {
  button.disabled = true;
  button.textContent = 'جارٍ تأكيد الطلب…';
  try {
    await new Promise(resolve => setTimeout(resolve, 700));
    const order = {
      id: `WS-${Date.now().toString().slice(-6)}`,
      userId: user.id,
      createdAt: new Date().toISOString(),
      status: 'قيد المراجعة',
      customer: { name: draft.name.trim(), phone: draft.phone, email: draft.email.trim() },
      address: { governorate: draft.governorate, area: draft.area.trim(), street: draft.street.trim(), notes: draft.notes.trim() },
      payment: draft.payment,
      items: lines.map(l => ({ id: l.id, name: l.product.name, size: l.size, qty: l.qty, price: l.product.price })),
      totals: { subtotal: totals.subtotal, discount: totals.discount, shipping: totals.shipping, total: totals.total, coupon: totals.couponCode }
    };
    if (!save(KEYS.orders, [...getOrders(), order])) throw new Error('تعذّر حفظ الطلب');
    clearCart();
    removeCoupon();
    history.replaceState(null, '', `?order=${order.id}`);
    showToast('تم تأكيد طلبك بنجاح', { type: 'success' });
    renderSuccess(order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    button.disabled = false;
    button.textContent = 'تأكيد الطلب';
    showToast('تعذّر تأكيد الطلب، حاولي مرة أخرى.', { type: 'error' });
  }
}

function renderSuccess(order) {
  const pay = paymentOf(order.payment);
  const waText = `مرحباً وسن، قمت بتأكيد الطلب رقم ${order.id}.\n` +
    order.items.map(i => `• ${i.name} | ${i.size} | × ${i.qty}`).join('\n') +
    `\nالإجمالي: ${formatPrice(order.totals.total)}`;
  root.innerHTML = `
    ${steps(3)}
    <section class="success" role="status" aria-live="polite">
      <span class="success-icon">${ICONS.check}</span>
      <h1>تم استلام طلبك بنجاح!</h1>
      <p>شكراً لك يا ${esc(order.customer.name.split(/\s+/)[0])}. رقم طلبك:</p>
      <p class="order-id" dir="ltr">${esc(order.id)}</p>
      <div class="success-box">
        <p><b>التوصيل إلى:</b> ${esc(order.address.governorate)} – ${esc(order.address.area)}</p>
        <p><b>طريقة الدفع:</b> ${esc(pay.label)}</p>
        <p><b>عدد القطع:</b> ${order.items.reduce((n, i) => n + i.qty, 0)}</p>
        <p><b>الإجمالي:</b> ${formatPrice(order.totals.total)}</p>
      </div>
      <p class="hint">هذا طلب تجريبي لمشروع دراسي، ولم يتم أي دفع حقيقي.</p>
      <div class="review-actions">
        <a class="btn btn-big" href="products.html">متابعة التسوق</a>
        <a class="btn btn-outline" href="${waLink(waText)}" target="_blank" rel="noopener">إرسال تفاصيل الطلب عبر واتساب</a>
      </div>
    </section>`;
}

async function start() {
  root.innerHTML = loadingBlock('جارٍ تجهيز صفحة الطلب…');
  try {
    products = await fetchProducts();
  } catch (error) {
    root.innerHTML = errorBlock(error.message);
    root.querySelector('[data-retry]').addEventListener('click', start);
    return;
  }

  const orderId = getParam('order');
  const done = orderId && getOrders().find(o => o.id === orderId && o.userId === user.id);
  if (done) { renderSuccess(done); return; }

  const lines = cartLines(products);
  if (lines.length === 0) {
    root.innerHTML = emptyBlock({
      title: 'لا توجد قطع في السلة',
      text: 'أضيفي قطعاً إلى السلة أولاً ثم عودي لإتمام الطلب.',
      href: 'products.html', action: 'تصفّحي المنتجات'
    });
    return;
  }
  renderForm(lines, calcTotals(lines));
}

if (user) start();

return {};
})();
})();
