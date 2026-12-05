import { useState } from 'react';
import { api } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { renderInline } from './Blocks.jsx';
import Loader from './Loader.jsx';
import ErrorBox from './ErrorBox.jsx';

export default function StageExam({ lecture, exam, setExam, grade, setGrade }) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(null);

  const run = async (fn) => {
    setLoading(true);
    setError('');
    setRetry(() => () => run(fn));
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const generate = () =>
    run(async () => {
      const e = await api.exam({ lectureText: lecture.lectureText });
      setExam(e);
      setAnswers({});
      setGrade(null);
    });

  const submit = () =>
    run(async () => {
      setGrade(await api.grade({ lectureText: lecture.lectureText, exam, answers }));
    });

  const set = (id, v) => setAnswers((a) => ({ ...a, [id]: v }));
  const setTf = (id, patch) => setAnswers((a) => ({ ...a, [id]: { ...a[id], ...patch } }));

  if (!exam) {
    return (
      <div className="card space-y-4 text-center">
        <p className="leading-8">{t('examIntro')}</p>
        {loading ? (
          <Loader text={t('loadingExam')} />
        ) : (
          <button type="button" className="btn-primary w-full sm:w-auto" onClick={generate}>
            {t('createExam')}
          </button>
        )}
        {error && <ErrorBox message={error} onRetry={retry} />}
      </div>
    );
  }

  const Section = ({ title, children }) => (
    <div className="card space-y-5">
      <h2 className="text-lg font-bold text-indigo-700">{title}</h2>
      {children}
    </div>
  );

  const answerPlaceholder = t('writeAnswer');

  return (
    <div className="space-y-6">
      <Section title={t('definitions')}>
        {(exam.definitions || []).map((q, i) => (
          <div key={q.id} className="space-y-2">
            <p className="font-semibold">{i + 1}. {renderInline(q.question)}</p>
            <textarea
              className="input"
              rows={3}
              value={answers[q.id] || ''}
              onChange={(e) => set(q.id, e.target.value)}
              placeholder={answerPlaceholder}
            />
          </div>
        ))}
      </Section>

      <Section title={t('why')}>
        {(exam.why || []).map((q, i) => (
          <div key={q.id} className="space-y-2">
            <p className="font-semibold">{i + 1}. {renderInline(q.question)}</p>
            <textarea
              className="input"
              rows={3}
              value={answers[q.id] || ''}
              onChange={(e) => set(q.id, e.target.value)}
              placeholder={answerPlaceholder}
            />
          </div>
        ))}
      </Section>

      <Section title={t('trueFalse')}>
        {(exam.trueFalse || []).map((tf, i) => (
          <div key={tf.id} className="space-y-3 rounded-xl border p-4">
            <p className="font-semibold">{i + 1}. {renderInline(tf.statement)}</p>
            <div className="flex flex-wrap gap-4 sm:gap-6">
              {[true, false].map((v) => (
                <label key={String(v)} className="flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name={tf.id}
                    checked={answers[tf.id]?.choice === v}
                    onChange={() => setTf(tf.id, { choice: v })}
                  />
                  {v ? t('yes') : t('no')}
                </label>
              ))}
            </div>
            <input
              className="input"
              value={answers[tf.id]?.correction || ''}
              onChange={(e) => setTf(tf.id, { correction: e.target.value })}
              placeholder={t('correctIfFalse')}
            />
          </div>
        ))}
      </Section>

      <Section title={t('mcq')}>
        {(exam.mcq || []).map((m, i) => (
          <div key={m.id} className="space-y-2 rounded-xl border p-4">
            <p className="font-semibold">{i + 1}. {renderInline(m.question)}</p>
            {(m.options || []).map((op, j) => (
              <label key={j} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name={m.id}
                  checked={answers[m.id] === j}
                  onChange={() => set(m.id, j)}
                />
                {renderInline(op)}
              </label>
            ))}
          </div>
        ))}
      </Section>

      <div className="flex justify-center">
        <button type="button" className="btn-primary w-full sm:w-auto" disabled={loading} onClick={submit}>
          {t('submitExam')}
        </button>
      </div>

      {loading && <Loader text={t('loadingGrade')} />}
      {error && <ErrorBox message={error} onRetry={retry} />}

      {grade && (
        <div className="card space-y-5">
          <div className="text-center">
            <p className="text-sm text-slate-500">{t('total')}</p>
            <p className="text-3xl font-bold text-indigo-700 sm:text-4xl">
              {grade.total} / {grade.max}
            </p>
            <p className="text-slate-600">{grade.percent}%</p>
          </div>
          {grade.items.map((it) => (
            <div key={it.id} className="space-y-2 rounded-xl border p-4">
              <div className="flex justify-between gap-2 font-semibold">
                <span>{it.label}</span>
                <span>{it.points} / {it.maxPoints}</span>
              </div>
              <p className="leading-7">{renderInline(it.feedback)}</p>
              <div className="rounded-lg bg-emerald-50 p-3 leading-7 text-emerald-900">
                <span className="font-semibold">{t('modelAnswer')}: </span>
                {renderInline(it.modelAnswer)}
              </div>
            </div>
          ))}
          <div className="flex justify-center">
            <button type="button" className="btn-ghost w-full sm:w-auto" onClick={generate}>
              {t('newExam')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}