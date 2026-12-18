import { KEYS } from '../config.js';
import { load, save, remove } from './storage.js';

const emit = () => document.dispatchEvent(new CustomEvent('auth:change'));
const normEmail = email => email.trim().toLowerCase();

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  return [...data].reduce((h, b) => (h * 31 + b) >>> 0, 7).toString(16);
}

const makeSalt = () => [...crypto.getRandomValues(new Uint8Array(8))]
  .map(b => b.toString(16).padStart(2, '0')).join('');

const getUsers = () => {
  const users = load(KEYS.users, []);
  return Array.isArray(users) ? users : [];
};

export const currentUser = () => {
  const s = load(KEYS.session, null);
  return s && s.id && s.name ? s : null;
};
export const isLoggedIn = () => currentUser() !== null;

export async function register({ name, email, phone, password }) {
  try {
    const users = getUsers();
    const mail = normEmail(email);
    if (users.some(u => u.email === mail)) {
      return { ok: false, error: 'هذا البريد مسجّل مسبقاً. جرّبي تسجيل الدخول.' };
    }
    const salt = makeSalt();
    const user = {
      id: `u${Date.now().toString(36)}`,
      name: name.trim(), email: mail, phone: phone.trim(),
      salt, passHash: await hashPassword(password, salt),
      createdAt: new Date().toISOString()
    };
    if (!save(KEYS.users, [...users, user])) {
      return { ok: false, error: 'تعذّر حفظ الحساب: التخزين في المتصفح غير متاح.' };
    }
    startSession(user);
    return { ok: true, user: currentUser() };
  } catch (error) {
    return { ok: false, error: 'حدث خطأ غير متوقع أثناء إنشاء الحساب.' };
  }
}

export async function login(email, password) {
  try {
    const user = getUsers().find(u => u.email === normEmail(email));

    const bad = { ok: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
    if (!user) return bad;
    if (await hashPassword(password, user.salt) !== user.passHash) return bad;
    startSession(user);
    return { ok: true, user: currentUser() };
  } catch (error) {
    return { ok: false, error: 'حدث خطأ غير متوقع أثناء تسجيل الدخول.' };
  }
}

function startSession(user) {
  save(KEYS.session, { id: user.id, name: user.name, email: user.email, phone: user.phone });
  emit();
}

export function logout() {
  remove(KEYS.session);
  emit();
}
