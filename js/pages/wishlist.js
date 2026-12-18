import { fetchProducts } from '../modules/api.js';
import { getWishlist, clearWishlist } from '../modules/wishlist.js';
import {
  initLayout, productCard, loadingBlock, skeletonGrid, errorBlock, emptyBlock,
  bindProductActions, showToast, ICONS, bigIcon
} from '../modules/ui.js';

initLayout();

const root = document.getElementById('wishRoot');
let products = [];
let confirmClear = false;
bindProductActions(() => products);

function render() {
  const items = getWishlist()
    .map(id => products.find(p => p.id === id))
    .filter(Boolean);

  if (items.length === 0) {
    confirmClear = false;
    root.innerHTML = emptyBlock({
      icon: bigIcon(ICONS.heart),
      title: 'قائمة المفضلة فارغة',
      text: 'اضغطي على القلب في أي منتج لتحفظيه هنا وتعودي إليه لاحقاً.',
      href: 'products.html', action: 'تصفّحي المنتجات'
    });
    return;
  }
  root.innerHTML = `
    <div class="section-head">
      <p class="count" aria-live="polite">${items.length} منتج في المفضلة</p>
      <button type="button" class="link-btn" id="clearWish">${confirmClear ? 'اضغطي مرة ثانية للتأكيد' : 'إفراغ المفضلة'}</button>
    </div>
    <ul class="products">${items.map(productCard).join('')}</ul>`;
}

root.addEventListener('click', e => {
  if (!e.target.closest('#clearWish')) return;
  if (!confirmClear) { confirmClear = true; render(); return; }
  confirmClear = false;
  clearWishlist();
  showToast('تم إفراغ المفضلة', { type: 'success' });
});

document.addEventListener('wishlist:change', () => { if (products.length) render(); });

async function load() {
  root.innerHTML = skeletonGrid(4);
  try {
    products = await fetchProducts();
    render();
  } catch (error) {
    root.innerHTML = errorBlock(error.message);
    root.querySelector('[data-retry]').addEventListener('click', load);
  }
}
load();
