export const SHOP = {
  name: 'وسن',
  whatsapp: '972593646505',
  instagram: 'wasan.gaza',
  currency: '₪'
};

export const CATEGORIES = [
  { id: 'baby',  label: 'مواليد', image: 'images/hero-baby-panda.jpg' },
  { id: 'kids',  label: 'أطفال',  image: 'images/kids-pink-bow-set.jpg' },
  { id: 'women', label: 'حريمي',  image: 'images/hero-women-knit-set.jpg' }
];

export const API = {
  products: 'data/products.json',
  delay: 500
};

export const KEYS = {
  cart: 'wasan_cart_v2',
  coupon: 'wasan_coupon_v2',
  wishlist: 'wasan_wishlist_v2',
  users: 'wasan_users_v2',
  session: 'wasan_session_v2',
  orders: 'wasan_orders_v2'
};

export const MAX_QTY = 20;

export const SHIPPING = { flat: 20, freeOver: 250 };

export const COUPONS = {
  WASAN10:  { type: 'percent',  value: 10, label: 'خصم 10%' },
  SAVE20:   { type: 'fixed',    value: 20, label: 'خصم 20 ₪' },
  FREESHIP: { type: 'shipping', value: 0,  label: 'شحن مجاني' }
};

export const GOVERNORATES = ['شمال غزة', 'غزة', 'الوسطى', 'خان يونس', 'رفح'];

export const PAYMENT_METHODS = [
  { id: 'cod',  label: 'الدفع عند الاستلام', hint: 'تدفعين للمندوب عند وصول الطلب.' },
  { id: 'bank', label: 'تحويل بنكي (تجريبي)', hint: 'خيار تجريبي: لا يتم أي تحويل فعلي.' },
  { id: 'card', label: 'بطاقة إلكترونية (تجريبي)', hint: 'خيار تجريبي: لا تُدخلي أي بيانات بطاقة.' }
];
