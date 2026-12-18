import { SHIPPING, COUPONS, MAX_QTY } from '../config.js';
import { fetchProducts } from '../modules/api.js';
import { esc, formatPrice } from '../modules/utils.js';
import {
  getCart, cartLines, calcTotals, changeQty, removeFromCart, clearCart,
  applyCoupon, removeCoupon, getCouponCode
} from '../modules/cart.js';
import { isLoggedIn } from '../modules/auth.js';
import { initLayout, loadingBlock, errorBlock, emptyBlock, showToast } from '../modules/ui.js';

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
