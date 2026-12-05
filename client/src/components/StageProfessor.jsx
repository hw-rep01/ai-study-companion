import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import Blocks from './Blocks.jsx';
import AskProfessor from './AskProfessor.jsx';
import Loader from './Loader.jsx';
import ErrorBox from './ErrorBox.jsx';

export default function StageProfessor({ lecture, progress, setProgress, onNext }) {
  const { t } = useI18n();
  const [mode, setMode] = useState('step');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(null);

  const { index, items, full } = progress;
  const sections = lecture.sections || [];
  const cur = items[index];
  const isLast = index >= sections.length - 1;

  const patchItem = (i, patch) =>
    setProgress((p) => ({ ...p, items: { ...p.items, [i]: { ...p.items[i], ...patch } } }));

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

  const loadSection = (i) =>
    run(async () => {
      const data = await api.explain({
        lectureText: lecture.lectureText,
        mode: 'step',
        sectionTitle: sections[i].title,
        sectionSummary: sections[i].summary,
      });
      patchItem(i, { data });
    });

  useEffect(() => {
    if (mode === 'step' && sections.length && !items[index]) loadSection(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, index]);

  const submitAnswer = () =>
    run(async () => {
      const fb = await api.feedback({
        lectureText: lecture.lectureText,
        question: cur.data.question,
        hint: cur.data.hint,
        answer,
      });
      patchItem(index, { answer, feedback: fb });
    });

  const next = () => {
    setAnswer('');
    setProgress((p) => ({ ...p, index: p.index + 1 }));
  };

  const loadFull = () =>
    run(async () => {
      const data = await api.explain({ lectureText: lecture.lectureText, mode: 'full' });
      setProgress((p) => ({ ...p, full: data }));
    });

  const modes = [
    ['step', t('stepMode')],
    ['full', t('fullMode')],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist">
        {modes.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={mode === k}
            onClick={() => setMode(k)}
            className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              mode === k
                ? 'bg-indigo-600 text-white shadow'
                : 'border border-slate-300 bg-white hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'step' && (
        <div className="card space-y-5">
          <div className="flex flex-wrap justify-between gap-2 text-sm text-slate-500">
            <span>{t('sectionOf', { a: Math.min(index + 1, sections.length), b: sections.length })}</span>
            <span>{sections[index]?.title}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200">
            <div
              className="h-2 rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${(index / Math.max(sections.length, 1)) * 100}%` }}
            />
          </div>

          {cur?.data && (
            <>
              <h2 className="text-lg font-bold sm:text-xl">{cur.data.heading}</h2>
              <Blocks blocks={cur.data.blocks} />

              <div className="space-y-3 rounded-xl border bg-slate-50 p-4">
                <p className="font-semibold">
                  {t('quickCheck')}: {cur.data.question}
                </p>
                {cur.feedback ? (
                  <div className="rounded-lg bg-emerald-50 p-3 leading-7 text-emerald-800">
                    {cur.feedback.message}
                  </div>
                ) : (
                  <>
                    <textarea
                      className="input"
                      rows={3}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder={t('writeAnswer')}
                    />
                    <button
                      type="button"
                      className="btn-primary w-full sm:w-auto"
                      disabled={!answer.trim() || loading}
                      onClick={submitAnswer}
                    >
                      {t('submitAnswer')}
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {loading && <Loader text={t('loadingSection')} />}
          {error && <ErrorBox message={error} onRetry={retry} />}

          {cur?.feedback &&
            (isLast ? (
              <button type="button" className="btn-primary w-full sm:w-auto" onClick={onNext}>
                {t('finishToExam')}
              </button>
            ) : (
              <button type="button" className="btn-primary w-full sm:w-auto" onClick={next}>
                {t('nextSection')}
              </button>
            ))}
        </div>
      )}

      {mode === 'full' && (
        <div className="card space-y-5">
          {!full && !loading && (
            <button type="button" className="btn-primary w-full sm:w-auto" onClick={loadFull}>
              {t('generateFull')}
            </button>
          )}
          {loading && <Loader text={t('loadingFull')} />}
          {error && <ErrorBox message={error} onRetry={retry} />}
          {full && (
            <>
              <h2 className="text-lg font-bold sm:text-xl">{full.title}</h2>
              <Blocks blocks={full.blocks} />
            </>
          )}
        </div>
      )}

      <AskProfessor lectureText={lecture.lectureText} />
    </div>
  );
}