import { getParam, safeNext } from '../modules/utils.js';
import { bindForm } from '../modules/validators.js';
import { login, isLoggedIn } from '../modules/auth.js';
import { initLayout, showToast } from '../modules/ui.js';

initLayout();

document.querySelector('.auth-switch a').href += location.search;

const next = safeNext(getParam('next'));
if (isLoggedIn()) location.replace(next);

const form = document.getElementById('loginForm');
const alertBox = document.getElementById('formAlert');
const submitBtn = form.querySelector('button[type="submit"]');

if (getParam('reason') === 'checkout') {
  alertBox.className = 'form-alert info';
  alertBox.textContent = 'سجّلي دخولك أولاً لإتمام الطلب.';
}

document.getElementById('showPass').addEventListener('change', e => {
  form.elements.password.type = e.target.checked ? 'text' : 'password';
});

bindForm(form, async ({ email, password }) => {
  submitBtn.disabled = true;
  submitBtn.textContent = 'جارٍ الدخول…';
  const result = await login(email, password);
  if (!result.ok) {
    alertBox.className = 'form-alert error';
    alertBox.textContent = result.error;
    submitBtn.disabled = false;
    submitBtn.textContent = 'تسجيل الدخول';
    form.elements.password.value = '';
    form.elements.password.focus();
    return;
  }
  sessionStorage.setItem('flash', `أهلاً بعودتك يا ${result.user.name.split(/\s+/)[0]}!`);
  location.href = next;
});
