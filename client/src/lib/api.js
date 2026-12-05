import { getLang } from './i18n.jsx';

const ERRORS = {
  ar: { network: 'تعذر الاتصال بالخادم.', generic: 'حدث خطأ غير متوقع.' },
  ku: { network: 'پەیوەندی بە سێرڤەرەوە نەکرا.', generic: 'هەڵەیەکی چاوەڕواننەکراو ڕوویدا.' },
  en: { network: 'Could not connect to the server.', generic: 'An unexpected error occurred.' },
};

const msg = (key) => ERRORS[getLang()]?.[key] ?? ERRORS.ar[key];

const post = async (path, body) => {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, lang: getLang() }),
    });
  } catch {
    throw new Error(msg('network'));
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || msg('generic'));
  return data;
};

export const api = {
  analyze: (b) => post('/analyze', b),
  explain: (b) => post('/explain', b),
  feedback: (b) => post('/feedback', b),
  ask: (b) => post('/ask', b),
  exam: (b) => post('/exam', b),
  grade: (b) => post('/grade', b),
  capsule: (b) => post('/capsule', b),
};

export const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error(msg('file')));
    reader.readAsDataURL(file);
  });