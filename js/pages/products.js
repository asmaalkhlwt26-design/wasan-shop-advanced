import { CATEGORIES } from '../config.js';
import { fetchProducts } from '../modules/api.js';
import { normalize, debounce, getParam } from '../modules/utils.js';
import { initLayout, productCard, skeletonGrid, errorBlock, bindProductActions, catLabel } from '../modules/ui.js';

initLayout();

const $ = id => document.getElementById(id);
const gridEl = $('grid'), statusEl = $('status'), searchInput = $('search'), sortSelect = $('sort'),
      countEl = $('count'), noResults = $('noResults'), noResultsText = $('noResultsText');
const chips = [...document.querySelectorAll('.chip')];

const SORTERS = {
  default: null,
  'price-asc':  (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price
};

const state = { cat: 'all', q: '', sort: 'default' };
let products = [];
bindProductActions(() => products);

const getVisible = () => {
  const q = normalize(state.q);
  const list = products.filter(p =>
    (state.cat === 'all' || p.cat === state.cat) && (!q || normalize(p.name).includes(q)));
  const sorter = SORTERS[state.sort];
  return sorter ? [...list].sort(sorter) : list;
};

function syncUrl() {
  try {
    const params = new URLSearchParams();
    if (state.cat !== 'all') params.set('cat', state.cat);
    if (state.q.trim()) params.set('q', state.q.trim());
    if (state.sort !== 'default') params.set('sort', state.sort);
    const qs = params.toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  } catch (error) {  }
}

function render() {
  const list = getVisible();
  gridEl.innerHTML = list.map(productCard).join('');
  gridEl.hidden = list.length === 0;
  noResults.hidden = list.length !== 0;
  if (list.length === 0) {
    noResultsText.textContent = state.q.trim()
      ? `لا توجد نتائج لـ «${state.q.trim()}»${state.cat !== 'all' ? ` في قسم ${catLabel(state.cat)}` : ''}.`
      : 'لا توجد منتجات في هذا القسم حالياً.';
  }
  countEl.textContent = list.length === 0 ? '' : `يعرض ${list.length} من ${products.length} منتجاً`;
  chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.cat === state.cat)));
  syncUrl();
}

function resetFilters() {
  Object.assign(state, { cat: 'all', q: '', sort: 'default' });
  searchInput.value = '';
  sortSelect.value = 'default';
  render();
}

async function load() {
  noResults.hidden = true;
  gridEl.hidden = true;
  countEl.textContent = '';
  statusEl.innerHTML = skeletonGrid(8);
  try {
    products = await fetchProducts();
    statusEl.innerHTML = '';
    render();
  } catch (error) {
    statusEl.innerHTML = errorBlock(error.message);
    statusEl.querySelector('[data-retry]').addEventListener('click', load);
  }
}

searchInput.addEventListener('input', debounce(() => { state.q = searchInput.value; if (products.length) render(); }, 150));
sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; if (products.length) render(); });
chips.forEach(c => c.addEventListener('click', () => { state.cat = c.dataset.cat; if (products.length) render(); }));
$('resetFilters').addEventListener('click', resetFilters);
$('searchForm').addEventListener('submit', e => e.preventDefault());

const cat = getParam('cat'), sort = getParam('sort');
if (CATEGORIES.some(c => c.id === cat)) state.cat = cat;
if (sort in SORTERS) state.sort = sort;
state.q = getParam('q') || '';
searchInput.value = state.q;
sortSelect.value = state.sort;
load();
