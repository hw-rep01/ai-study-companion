import express from 'express';
import { askGemini, AppError, langStore } from './gemini.js';

export const router = express.Router();

const MAX_TEXT = 60_000;
const SUPPORTED = ['ar', 'ku', 'en'];

const ok = (fn) => async (req, res, next) => {
  try {
    const lang = SUPPORTED.includes(req.body?.lang) ? req.body.lang : 'ar';
    res.json(await langStore.run(lang, () => fn(req.body || {})));
  } catch (e) {
    next(e);
  }
};

const need = (cond, msg) => {
  if (!cond) throw new AppError(msg, 400);
};

const ctx = (lectureText) => {
  need(lectureText?.trim(), 'نص المحاضرة مفقود. ابدأ من خطوة رفع الملزمة.');
  return { text: `نص المحاضرة:\n"""\n${lectureText.slice(0, MAX_TEXT)}\n"""` };
};

const BLOCKS = `عناصر المحتوى المسموحة داخل "blocks" فقط:
{"type":"h","text":"عنوان فرعي"}
{"type":"p","text":"فقرة شارحة"}
{"type":"ul","items":["نقطة","نقطة"]}
{"type":"analogy","text":"تشبيه من الحياة اليومية"}
{"type":"table","headers":["..."],"rows":[["..."]]}
ضع المصطلحات الإنجليزية بين **...** مع ترجمتها.`;

// ---------- 1) تحليل الملزمة ----------
router.post('/analyze', ok(async ({ file, text }) => {
  let parts;
  if (file?.data) {
    need(
      ['application/pdf', 'image/png', 'image/jpeg'].includes(file.mimeType),
      'نوع الملف غير مدعوم. ارفع ملف PDF أو صورة PNG/JPEG.'
    );
    parts = [{ inlineData: { mimeType: file.mimeType, data: file.data } }];
  } else {
    need(text?.trim(), 'يرجى رفع ملف أو إدخال نص الملزمة أولاً.');
    parts = [{ text: `نص الملزمة:\n"""\n${text.slice(0, MAX_TEXT)}\n"""` }];
  }

  const r = await askGemini({
    parts,
    instructions: `حلّل الملزمة وأعد JSON بالشكل التالي حرفياً:
{
 "title": "عنوان المحاضرة (مع الإنجليزي بين قوسين)",
 "lectureText": "شرح منظم للمحاضرة، مع المصطلحات الإنجليزية بين قوسين، في حدود 1500 كلمة",
 "overview": {"summary": "ما تدور حوله المحاضرة", "importance": "لماذا تهم الطالب", "objectives": ["هدف تعلم"]},
 "glossary": [{"en": "English term", "ar": "الترجمة", "meaning": "تعريف علمي من جملة واحدة"}],
 "sections": [{"title": "عنوان القسم", "summary": "جملة واحدة"}],
 "mindmap": {"label": "عنوان المحاضرة", "children": [{"label": "موضوع رئيسي", "children": [{"label": "مفهوم مفتاحي"}]}]}
}
المطلوب: 8 إلى 12 مصطلحاً في glossary، و3 إلى 6 أقسام في sections بالترتيب المنطقي. أعد JSON فقط.`,
  });

  return {
    title: r.title || 'محاضرة',
    lectureText: r.lectureText || text || '',
    overview: r.overview || {},
    glossary: r.glossary || [],
    sections: r.sections || [],
    mindmap: r.mindmap || { label: r.title || 'محاضرة', children: [] },
  };
}));

// ---------- 2) الشرح ----------
router.post('/explain', ok(async ({ lectureText, mode, sectionTitle, sectionSummary }) => {
  if (mode === 'full') {
    return askGemini({
      parts: [ctx(lectureText)],
      instructions: `اشرح المحاضرة كاملة من البداية إلى النهاية كأستاذ جامعي خبير.
أعد JSON: {"title":"عنوان المحاضرة","blocks":[...]}
${BLOCKS}
استخدم أقساماً (h) وتشبيهات، وجدولاً عند المقارنة.`,
    });
  }
  need(sectionTitle, 'عنوان القسم مفقود.');
  return askGemini({
    parts: [ctx(lectureText)],
    instructions: `اشرح القسم "${sectionTitle}" فقط (ملخصه: ${sectionSummary || ''}) بأسلوب أستاذ داعم.
أعد JSON: {"heading":"عنوان القسم","blocks":[...],"question":"سؤال فهم واحد قصير عن هذا القسم","hint":"الإجابة النموذجية المختصرة"}
${BLOCKS}
لا تشرح أقساماً أخرى.`,
  });
}));

// ---------- 3) تقييم إجابة فهم سريع ----------
router.post('/feedback', ok(async ({ lectureText, question, hint, answer }) => {
  need(answer?.trim(), 'الإجابة فارغة.');
  return askGemini({
    parts: [ctx(lectureText), { text: `السؤال: ${question}\nالإجابة النموذجية: ${hint}\nإجابة الطالب: ${answer}` }],
    instructions: `قيّم إجابة الطالب. أعد JSON:
{"verdict":"correct|partial|incorrect","message":"رسالة تشجيعية (2-3 جمل) توضح الصواب والخطأ بلطف، بلغة المحاضرة"}`,
  });
}));

// ---------- 4) اسأل الدكتور ----------
router.post('/ask', ok(async ({ lectureText, question }) => {
  need(question?.trim(), 'السؤال فارغ.');
  return askGemini({
    parts: [ctx(lectureText), { text: `سؤال الطالب: ${question}` }],
    instructions: `أجب عن سؤال الطالب بالاعتماد على المحاضرة فقط، وإن كان خارجها فوضّح ذلك بلطف، بلغة المستخدم.
أعد JSON: {"answer":"الإجابة مع المصطلحات الإنجليزية"}`,
  });
}));

// ---------- 5) الاختبار الشامل ----------
router.post('/exam', ok(async ({ lectureText }) => {
  return askGemini({
    parts: [ctx(lectureText)],
    instructions: `أنشئ اختباراً جامعياً شاملاً يغطي المحاضرة كاملة. أعد JSON بالشكل:
{
 "definitions":[{"id":"d1","question":"","modelAnswer":"","keyPoints":[""]},{"id":"d2","question":"","modelAnswer":"","keyPoints":[""]}],
 "why":[{"id":"w1","question":"سؤال لماذا / علّل","modelAnswer":"","keyPoints":[""]},{"id":"w2","question":"","modelAnswer":"","keyPoints":[""]}],
 "trueFalse":[{"id":"t1","statement":"","isTrue":true,"correctedStatement":""}],
 "mcq":[{"id":"m1","question":"","options":["","","",""],"answerIndex":0,"explanation":""}]
}
المطلوب: 2 تعريفات، 2 تعليل، 3 عبارات صح/خطأ (اجعل عبارة أو عبارتين خاطئتين مع correctedStatement للتصحيح الصحيح)، 3 أسئلة اختيار متعدد بأربعة خيارات. نوّع موضع الإجابة الصحيحة.`,
  });
}));

// ---------- 6) التصحيح ----------
router.post('/grade', ok(async ({ lectureText, exam, answers = {} }) => {
  need(exam, 'لا يوجد اختبار للتصحيح. أنشئ اختباراً أولاً.');

  const queue = [
    ...(exam.definitions || []).map((q) => ({ id: q.id, kind: 'definition', maxPoints: 10, question: q.question, modelAnswer: q.modelAnswer, keyPoints: q.keyPoints, studentAnswer: answers[q.id] || '' })),
    ...(exam.why || []).map((q) => ({ id: q.id, kind: 'explain', maxPoints: 15, question: q.question, modelAnswer: q.modelAnswer, keyPoints: q.keyPoints, studentAnswer: answers[q.id] || '' })),
    ...(exam.trueFalse || []).filter((t) => !t.isTrue).map((t) => ({
      id: `${t.id}-fix`, kind: 'correction', maxPoints: 5, question: t.statement,
      modelAnswer: t.correctedStatement, keyPoints: [], studentAnswer: answers[t.id]?.correction || '',
    })),
  ];

  let graded = {};
  if (queue.length) {
    const r = await askGemini({
      parts: [ctx(lectureText), { text: `بيانات التصحيح:\n${JSON.stringify(queue, null, 1)}` }],
      instructions: `صحّح كل عنصر بعدل ووضوح. امنح نقاطاً جزئية حسب اكتمال النقاط الجوهرية (keyPoints)، ولا تمنح أي نقطة لإجابة فارغة أو غير مرتبطة. لا تتجاوز maxPoints.
أعد JSON: {"results":[{"id":"","points":0,"feedback":"تعليق يوضح ما نقص، بلغة المستخدم"}]}`,
    });
    graded = Object.fromEntries((r.results || []).map((x) => [x.id, x]));
  }

  const score = (id, max) => {
    const g = graded[id];
    return {
      points: Math.max(0, Math.min(max, Number(g?.points) || 0)),
      feedback: g?.feedback || 'لم يتم تقييم هذه الإجابة.',
    };
  };

  const items = [];
  (exam.definitions || []).forEach((q) => {
    const s = score(q.id, 10);
    items.push({ id: q.id, label: 'definition', ...s, maxPoints: 10, modelAnswer: q.modelAnswer });
  });
  (exam.why || []).forEach((q) => {
    const s = score(q.id, 15);
    items.push({ id: q.id, label: 'explain', ...s, maxPoints: 15, modelAnswer: q.modelAnswer });
  });
  (exam.trueFalse || []).forEach((t) => {
    const chosen = answers[t.id]?.choice;
    let points = chosen === t.isTrue ? 5 : 0;
    let feedback = chosen === t.isTrue ? 'correct' : `correct answer: ${t.isTrue ? 'true' : 'false'}`;
    let maxPoints = 5;
    if (!t.isTrue) {
      const s = score(`${t.id}-fix`, 5);
      points += s.points;
      feedback += ` ${s.feedback}`;
      maxPoints = 10;
    }
    items.push({ id: t.id, label: 'trueFalse', points, maxPoints, feedback, modelAnswer: t.isTrue ? 'true' : t.correctedStatement });
  });
  (exam.mcq || []).forEach((m) => {
    const correct = answers[m.id] === m.answerIndex;
    items.push({
      id: m.id, label: 'mcq', points: correct ? 5 : 0, maxPoints: 5,
      feedback: correct ? 'correct' : 'incorrect',
      modelAnswer: `${m.options[m.answerIndex]}${m.explanation ? ` — ${m.explanation}` : ''}`,
    });
  });

  const total = items.reduce((s, i) => s + i.points, 0);
  const max = items.reduce((s, i) => s + i.maxPoints, 0);
  return { total, max, percent: max ? Math.round((total / max) * 100) : 0, items };
}));

// ---------- 7) كبسولة ليلة الامتحان ----------
router.post('/capsule', ok(async ({ lectureText }) => {
  return askGemini({
    parts: [ctx(lectureText)],
    instructions: `أنشئ ملخصاً مركزاً جداً لليلة الامتحان: تعريفات أساسية، ومبادئ وخطوات، وجدول مقارنة إن أمكن، بلغة المستخدم.
أعد JSON: {"sections":[{"title":"","blocks":[...]}]} وعدد الأقسام من 4 إلى 7.
${BLOCKS}`,
  });
}));