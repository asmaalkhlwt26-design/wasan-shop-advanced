import { toLatinDigits, waLink } from '../modules/utils.js';
import { bindForm } from '../modules/validators.js';
import { initLayout, showToast } from '../modules/ui.js';

initLayout();

const form = document.getElementById('contactForm');
const okMsg = document.getElementById('formOk');

bindForm(form, data => {
  const text =
    `مرحباً وسن، أنا ${data.name.trim()}.\n` +
    `رقم جوالي: ${toLatinDigits(data.phone).trim()}\n` +
    `رسالتي: ${data.message.trim()}`;
  window.open(waLink(text), '_blank', 'noopener');
  okMsg.textContent = 'تم تجهيز رسالتك. أكملي الإرسال من نافذة واتساب التي فُتحت.';
  showToast('تم تجهيز رسالتك بنجاح', { type: 'success' });
  form.reset();
});
