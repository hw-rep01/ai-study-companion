import { AsyncLocalStorage } from 'node:async_hooks';

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

export const langStore = new AsyncLocalStorage();

const SYSTEM = `أنت أستاذ جامعي خبير ومتعاون.
احتفظ دائماً بالمصطلح الإنجليزي العلمي بجانب ترجمته، وميّزه بـ **...** عند الشرح.
أجب بصيغة JSON صالحة فقط عند الطلب، دون أي نص خارجها، ولا تترجم مفاتيح JSON.`;

const LANG_RULES = {
  ar: 'اكتب كل المحتوى بالعربية الفصحى الواضحة والمنظمة، واحتفظ بالمصطلح الإنجليزي بجانب ترجمته.',
  ku: 'اكتب كل المحتوى بالكوردية السورانية (Central Kurdish) بالحروف العربية، واحتفظ بالمصطلح الإنجليزي بجانب ترجمته الكوردية.',
  en: 'Write all content in clear academic English.',
};

export class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

/**
 * يستدعي Gemini ويعيد JSON مُحلَّلاً (أو نصاً إذا json=false).
 * اللغة تُقرأ تلقائياً من langStore التي يضبطها routes.js لكل طلب.
 */
export async function askGemini({ parts = [], instructions, json = true }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AppError('لم يتم ضبط مفتاح Gemini في ملف server/.env', 500);

  const lang = langStore.getStore() || 'ar';

  const body = {
    systemInstruction: { parts: [{ text: `${SYSTEM}\n${LANG_RULES[lang]}` }] },
    contents: [{ role: 'user', parts: [...parts, { text: instructions }] }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 8192,
      ...(MODEL.startsWith('gemini-2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      ...(json ? { responseMimeType: 'application/json' } : {}),
    },
  };

  let res;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120_000),
      }
    );
  } catch {
    throw new AppError('تعذر الوصول إلى خدمة الذكاء الاصطناعي. تحقق من الاتصال بالإنترنت.', 503);
  }

  if (!res.ok) {
    const details = await res.text();
    console.error('Gemini error', res.status, details);
    const msg =
      res.status === 429 ? 'تم تجاوز حد الاستخدام المجاني مؤقتاً. انتظر دقيقة ثم حاول مرة أخرى.'
      : res.status === 400 ? 'الملف أو الطلب غير مقبول. تأكد من نوع الملف وحجمه.'
      : res.status === 403 ? 'مفتاح Gemini غير صالح أو غير مفعّل. تحقق من server/.env.'
      : 'خدمة الذكاء الاصطناعي غير متاحة مؤقتاً.';
    throw new AppError(msg, res.status === 429 ? 429 : 502);
  }

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text || '')
    .join('')
    .trim();

  if (!text) throw new AppError('لم يُرجع الذكاء الاصطناعي أي محتوى. أعد المحاولة.', 502);
  if (!json) return text;

  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim());
  } catch {
    throw new AppError('تعذر قراءة استجابة الذكاء الاصطناعي. أعد المحاولة.', 502);
  }
}


