import { getParam, safeNext } from '../modules/utils.js';
import { bindForm } from '../modules/validators.js';
import { register, isLoggedIn } from '../modules/auth.js';
import { initLayout } from '../modules/ui.js';

initLayout();

document.querySelector('.auth-switch a').href += location.search;

const next = safeNext(getParam('next'));
if (isLoggedIn()) location.replace(next);

const form = document.getElementById('registerForm');
const alertBox = document.getElementById('formAlert');
const submitBtn = form.querySelector('button[type="submit"]');

document.getElementById('showPass').addEventListener('change', e => {
  const type = e.target.checked ? 'text' : 'password';
  form.elements.password.type = type;
  form.elements.confirm.type = type;
});

bindForm(form, async data => {
  submitBtn.disabled = true;
  submitBtn.textContent = 'جارٍ إنشاء الحساب…';
  const result = await register(data);
  if (!result.ok) {
    alertBox.className = 'form-alert error';
    alertBox.textContent = result.error;
    submitBtn.disabled = false;
    submitBtn.textContent = 'إنشاء الحساب';
    return;
  }
  sessionStorage.setItem('flash', `تم إنشاء حسابك بنجاح. أهلاً ${result.user.name.split(/\s+/)[0]}!`);
  location.href = next;
});
