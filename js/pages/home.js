import { CATEGORIES } from '../config.js';
import { fetchProducts } from '../modules/api.js';
import { initLayout, productCard, skeletonGrid, errorBlock, bindProductActions } from '../modules/ui.js';

initLayout();

const catsEl = document.getElementById('categories');
const featuredEl = document.getElementById('featured');
let products = [];
bindProductActions(() => products);

async function load() {
  featuredEl.innerHTML = skeletonGrid(4);
  try {
    products = await fetchProducts();
    catsEl.innerHTML = CATEGORIES.map(c => `
      <li>
        <a class="cat-card" href="products.html?cat=${c.id}">
          <img src="${c.image}" alt="" width="356" height="415" loading="lazy">
          <span class="cat-name">${c.label}</span>
          <span class="cat-count">${products.filter(p => p.cat === c.id).length} قطع</span>
        </a>
      </li>`).join('');
    featuredEl.innerHTML = `<ul class="products">${products.filter(p => p.featured).map(productCard).join('')}</ul>`;
  } catch (error) {
    featuredEl.innerHTML = errorBlock(error.message);
    featuredEl.querySelector('[data-retry]').addEventListener('click', load);
  }
}
load();
