import { MAX_QTY } from '../config.js';
import { fetchProducts, findById } from '../modules/api.js';
import { esc, getParam, waLink } from '../modules/utils.js';
import { addToCart } from '../modules/cart.js';
import { isWished, toggleWish } from '../modules/wishlist.js';
import {
  initLayout, productCard, priceHtml, catLabel, crumbs, loadingBlock, errorBlock,
  emptyBlock, showToast, bindProductActions, ICONS
} from '../modules/ui.js';

initLayout();

const root = document.getElementById('detail');
let products = [];
bindProductActions(() => products);

function renderNotFound() {
  document.title = 'المنتج غير موجود | وسن';
  root.innerHTML = emptyBlock({
    icon: ICONS.alert, title: 'لم نجد هذا المنتج',
    text: 'ربما تغيّر الرابط أو لم يعد المنتج متوفراً. اختاري منتجاً من صفحة المنتجات.',
    href: 'products.html', action: 'تصفّحي كل المنتجات'
  });
}

function renderProduct(p) {
  document.title = `${p.name} | وسن`;
  const wished = isWished(p.id);
  root.innerHTML = `
    ${crumbs([{ href: 'index.html', label: 'الرئيسية' }, { href: `products.html?cat=${p.cat}`, label: catLabel(p.cat) }, { label: p.name }])}
    <div class="detail-grid">
      <figure class="detail-img"><img src="${p.image}" alt="${esc(p.alt)}" width="356" height="415"></figure>
      <div class="detail-info">
        <span class="p-cat">${catLabel(p.cat)}</span>
        <h1>${esc(p.name)}</h1>
        <p class="detail-price">${priceHtml(p)}</p>
        <p class="detail-desc">${esc(p.desc)}</p>

        <fieldset class="size-box">
          <legend>اختاري المقاس</legend>
          <div class="sizes">
            ${p.sizes.map((s, i) => `
              <label class="size">
                <input type="radio" name="size" value="${esc(s)}"${i === 0 ? ' checked' : ''}>
                <span>${esc(s)}</span>
              </label>`).join('')}
          </div>
        </fieldset>

        <div class="buy-row">
          <div class="qty" role="group" aria-label="الكمية">
            <button type="button" id="qMinus" aria-label="تقليل الكمية">−</button>
            <output id="qVal" aria-live="polite">1</output>
            <button type="button" id="qPlus" aria-label="زيادة الكمية">+</button>
          </div>
          <button class="btn btn-big" type="button" id="addBtn">أضيفي إلى السلة</button>
          <button class="btn btn-outline wish-detail" type="button" id="wishBtn" aria-pressed="${wished}">
            ${ICONS.heart}<span>${wished ? 'في المفضلة' : 'أضيفي للمفضلة'}</span>
          </button>
        </div>
        <a class="wa-direct" id="waDirect" target="_blank" rel="noopener">أو اطلبي هذه القطعة مباشرة عبر واتساب</a>

        <ul class="perks">
          <li>التوصيل داخل غزة، وتفاصيله تُؤكَّد عبر واتساب</li>
          <li>الطلب والدفع بالتنسيق المباشر مع المتجر</li>
        </ul>
      </div>
    </div>
    <section class="related" aria-labelledby="relTitle">
      <h2 id="relTitle">قد يعجبك أيضاً</h2>
      <ul class="products" id="related"></ul>
    </section>`;

  let qty = 1;
  const qVal = document.getElementById('qVal');
  const selectedSize = () => root.querySelector('input[name="size"]:checked').value;
  const updateWa = () => {
    document.getElementById('waDirect').href = waLink(
      `مرحباً وسن، أريد طلب: ${p.name}\nالمقاس: ${selectedSize()}\nالكمية: ${qty}`);
  };
  const setQty = n => { qty = Math.max(1, Math.min(MAX_QTY, n)); qVal.textContent = qty; updateWa(); };

  document.getElementById('qMinus').addEventListener('click', () => setQty(qty - 1));
  document.getElementById('qPlus').addEventListener('click', () => setQty(qty + 1));
  root.querySelectorAll('input[name="size"]').forEach(r => r.addEventListener('change', updateWa));
  document.getElementById('addBtn').addEventListener('click', () => {
    addToCart(p, selectedSize(), qty);
    showToast(`تمت إضافة «${p.name}» (${selectedSize()}) × ${qty} إلى السلة`,
      { type: 'success', link: { href: 'cart.html', label: 'عرض السلة' } });
  });
  const wishBtn = document.getElementById('wishBtn');
  wishBtn.addEventListener('click', () => {
    const added = toggleWish(p.id);
    wishBtn.setAttribute('aria-pressed', String(added));
    wishBtn.querySelector('span').textContent = added ? 'في المفضلة' : 'أضيفي للمفضلة';
    showToast(added ? 'أُضيف المنتج إلى المفضلة' : 'أُزيل المنتج من المفضلة', { type: 'success' });
  });
  updateWa();

  const related = products.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  document.getElementById('related').innerHTML = related.map(productCard).join('');
}

async function load() {
  root.innerHTML = loadingBlock('جارٍ تحميل المنتج…');
  try {
    products = await fetchProducts();
    const product = findById(products, getParam('id'));
    product ? renderProduct(product) : renderNotFound();
  } catch (error) {
    root.innerHTML = errorBlock(error.message);
    root.querySelector('[data-retry]').addEventListener('click', load);
  }
}
load();
