import { toLatinDigits } from './utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:(?:\+|00)?97[02]|0)5\d{8}$/;

export const rules = {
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

export function validateField(field, form) {
  const rule = ruleOf(field);
  if (!rule) return true;
  const error = rule(field.value, form);
  const out = document.getElementById(`${field.name}Err`);
  if (out) out.textContent = error;
  field.classList.toggle('is-invalid', Boolean(error));
  field.setAttribute('aria-invalid', String(Boolean(error)));
  return !error;
}

export function bindForm(form, onValid) {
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
