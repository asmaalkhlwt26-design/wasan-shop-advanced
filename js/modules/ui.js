import { SHOP, CATEGORIES } from '../config.js';
import { esc, formatPrice, waLink } from './utils.js';
import { cartCount, addToCart } from './cart.js';
import { isWished, toggleWish, wishCount } from './wishlist.js';
import { currentUser, logout } from './auth.js';

export const catLabel = id => CATEGORIES.find(c => c.id === id)?.label ?? '';

export const priceHtml = p => p.oldPrice
  ? `<span>${formatPrice(p.price)}</span> <s class="old-price">${formatPrice(p.oldPrice)}</s>`
  : formatPrice(p.price);

const svg = (body, size = 20) => `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const ICONS = {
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
export function showToast(message, { type = 'info', link } = {}) {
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

export const loadingBlock = (text = 'جارٍ التحميل…') => `
  <div class="state state-loading" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span><p>${esc(text)}</p>
  </div>`;

export const skeletonGrid = (n = 8) => `
  <ul class="products" aria-hidden="true">
    ${Array.from({ length: n }, () => '<li class="product"><div class="skeleton sk-img"></div><div class="skeleton sk-line"></div><div class="skeleton sk-line short"></div></li>').join('')}
  </ul>
  <p class="sr-only" role="status">جارٍ تحميل المنتجات…</p>`;

export const errorBlock = (message, retryLabel = 'إعادة المحاولة') => `
  <div class="empty state-error" role="alert">
    ${ICONS.alert}
    <h2>حدثت مشكلة</h2>
    <p>${esc(message)}</p>
    <button class="btn" type="button" data-retry>${esc(retryLabel)}</button>
  </div>`;

export const bigIcon = svgText => svgText.replace('width="24" height="24"', 'width="64" height="64"');

export const emptyBlock = ({ icon = bigIcon(ICONS.cart), title, text, href, action }) => `
  <div class="empty">
    ${icon}
    <h2>${esc(title)}</h2>
    <p>${esc(text)}</p>
    ${href ? `<a class="btn" href="${href}">${esc(action)}</a>` : ''}
  </div>`;

export const crumbs = items => `
  <nav class="crumbs" aria-label="مسار الصفحة">
    ${items.map((it, i) => i === items.length - 1
      ? `<span aria-current="page">${esc(it.label)}</span>`
      : `<a href="${it.href}">${esc(it.label)}</a> <span aria-hidden="true">›</span>`).join(' ')}
  </nav>`;

export function productCard(p) {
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

export function syncWishButtons() {
  document.querySelectorAll('[data-wish]').forEach(btn => {
    const on = isWished(btn.dataset.wish);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(/^(إزالة|إضافة)/, on ? 'إزالة' : 'إضافة')
      .replace(/(من|إلى) المفضلة$/, `${on ? 'من' : 'إلى'} المفضلة`));
  });
}

export function bindProductActions(getProducts) {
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

export function initLayout() {
  renderHeader();
  renderFooter();
  updateBadges();
  document.addEventListener('cart:change', updateBadges);
  document.addEventListener('wishlist:change', () => { updateBadges(); syncWishButtons(); });
  document.addEventListener('auth:change', () => { renderHeader(); updateBadges(); });

  const flash = sessionStorage.getItem('flash');
  if (flash) { sessionStorage.removeItem('flash'); showToast(flash, { type: 'success' }); }
}
