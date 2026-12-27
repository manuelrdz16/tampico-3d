// Localización estática: es (predeterminado), nhe (Náhuatl de la Huasteca), en y pt.
import es from './es.json' with { type: 'json' };
import nhe from './nhe.json' with { type: 'json' };
import en from './en.json' with { type: 'json' };
import pt from './pt.json' with { type: 'json' };

export const STORAGE_KEY = 'tampico3d-lang';

export const LOCALES = [
  { code: 'es', short: 'ES', label: 'Español', htmlLang: 'es-MX', intl: 'es-MX' },
  { code: 'nhe', short: 'NAH', label: 'Nahuatl (Huasteca)', htmlLang: 'nhe', intl: 'es-MX' },
  { code: 'en', short: 'EN', label: 'English', htmlLang: 'en', intl: 'en-US' },
  { code: 'pt', short: 'PT', label: 'Português', htmlLang: 'pt-BR', intl: 'pt-BR' },
];

const DICTS = { es, nhe, en, pt };
const ALIASES = { es: 'es', 'es-mx': 'es', nhe: 'nhe', nah: 'nhe', en: 'en', 'en-us': 'en', pt: 'pt', 'pt-br': 'pt' };

function normalize(code) {
  if (!code) return null;
  const k = String(code).trim().toLowerCase();
  return ALIASES[k] ?? ALIASES[k.split('-')[0]] ?? null;
}

function detectInitial() {
  if (typeof location !== 'undefined') {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      const fromUrl = normalize(q);
      if (fromUrl) return fromUrl;
    } catch { /* sin URL */ }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const fromStore = normalize(localStorage.getItem(STORAGE_KEY));
      if (fromStore) return fromStore;
    } catch { /* sin almacenamiento */ }
  }
  return 'es';
}

let current = detectInitial();
const listeners = new Set();

function lookup(dict, key) {
  let cur = dict;
  for (const part of String(key).split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}

export function getLang() {
  return current;
}

export function getLocale(code = current) {
  return LOCALES.find(l => l.code === code) ?? LOCALES[0];
}

export function getIntlLocale() {
  return getLocale().intl;
}

export function raw(key) {
  const v = lookup(DICTS[current], key);
  return v !== undefined ? v : lookup(DICTS.es, key);
}

export function t(key, vars) {
  const v = raw(key);
  if (typeof v !== 'string') return typeof v === 'number' ? String(v) : String(key);
  if (!vars) return v;
  return v.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Convierte tokens {{b}}...{{/b}} y {{a1}}...{{/a1}} en HTML seguro con enlaces externos. */
export function rich(key, links = {}) {
  const s = t(key)
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
    .replace(/\{\{b\}\}([\s\S]*?)\{\{\/b\}\}/g, '<b>$1</b>')
    .replace(/\{\{(a\d+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, k, text) => {
      const href = links[k];
      return href ? `<a href="${href}" target="_blank" rel="noopener">${text}</a>` : text;
    });
  return s;
}

export function applyDocumentMeta() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = getLocale().htmlLang;
  document.title = t('meta.title');
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', t('meta.description'));
}

export function setLang(code, { syncUrl = true } = {}) {
  const next = normalize(code);
  if (!next || next === current) return current;
  current = next;
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(STORAGE_KEY, current); } catch { /* */ }
  }
  if (syncUrl && typeof location !== 'undefined' && typeof history !== 'undefined') {
    try {
      const u = new URL(location.href);
      if (current === 'es') u.searchParams.delete('lang');
      else u.searchParams.set('lang', current);
      history.replaceState(null, '', u.href);
    } catch { /* */ }
  }
  applyDocumentMeta();
  for (const fn of listeners) {
    try { fn(current); } catch (e) { console.warn('i18n listener', e); }
  }
  return current;
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

applyDocumentMeta();
