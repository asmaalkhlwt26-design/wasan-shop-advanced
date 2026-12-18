import { GOVERNORATES, PAYMENT_METHODS } from '../config.js';
import { fetchProducts } from '../modules/api.js';
import { esc, formatPrice, getParam, waLink, toLatinDigits } from '../modules/utils.js';
import { bindForm } from '../modules/validators.js';
import { currentUser } from '../modules/auth.js';
import { cartLines, calcTotals, clearCart, removeCoupon } from '../modules/cart.js';
import { load, save } from '../modules/storage.js';
import { KEYS } from '../config.js';
import {
  initLayout, loadingBlock, errorBlock, emptyBlock, showToast, crumbs, ICONS
} from '../modules/ui.js';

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
