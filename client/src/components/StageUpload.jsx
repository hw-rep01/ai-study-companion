import { useRef, useState } from 'react';
import { api, fileToBase64 } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { SAMPLE_TEXT } from '../data/sample.js';
import { renderInline } from './Blocks.jsx';
import Loader from './Loader.jsx';
import ErrorBox from './ErrorBox.jsx';

const MAX_MB = 15;
const fmtSize = (b) => (b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);

export default function StageUpload({ lecture, onLecture, onNext }) {
  const { t } = useI18n();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [text, setText] = useState('');
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(null);

  const runAnalyze = async (buildPayload) => {
    setLoading(true);
    setError('');
    setRetry(() => () => runAnalyze(buildPayload));
    try {
      const payload = await buildPayload();
      onLecture(await api.analyze(payload));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const pickFile = (f) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.type.startsWith('image/')) {
      setError(t('fileTypeError'));
      return;
    }
    if (f.size > MAX_MB * 1048576) {
      setError(t('fileTooBig', { max: MAX_MB }));
      return;
    }
    setError('');
    setFile(f);
  };

  return (
    <section className="space-y-5 sm:space-y-6">
      <div className="card">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{t('startTitle')}</h2>
        <p className="mt-1 text-sm leading-7 text-slate-600 sm:text-base">{t('startDesc')}</p>
      </div>

      <div className="card space-y-5">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files[0]); }}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition sm:py-10 ${
            drag ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/40'
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-2xl text-indigo-600">
            ⬆
          </span>
          <span className="font-semibold text-slate-800">{t('pickFile')}</span>
          <span className="text-xs text-slate-500 sm:text-sm">{t('maxSize', { max: MAX_MB })}</span>
          {file && (
            <span className="mt-2 max-w-full truncate rounded-full bg-white px-4 py-1.5 text-sm font-medium text-indigo-700 shadow-sm" dir="ltr">
              {file.name} · {fmtSize(file.size)}
            </span>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,image/*"
          className="hidden"
          onChange={(e) => pickFile(e.target.files[0])}
        />

        {file && (
          <button
            type="button"
            className="btn-primary w-full sm:w-auto"
            disabled={loading}
            onClick={() => runAnalyze(async () => ({ file: { mimeType: file.type, data: await fileToBase64(file) } }))}
          >
            {t('analyzeFile')}
          </button>
        )}

        <div className="space-y-2">
          <label htmlFor="lecture-text" className="block text-sm font-semibold text-slate-700">
            {t('pasteLabel')}
          </label>
          <textarea
            id="lecture-text"
            className="input min-h-32 resize-y sm:min-h-40"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('pastePlaceholder')}
          />
          <button
            type="button"
            className="btn-ghost w-full sm:w-auto"
            disabled={loading || !text.trim()}
            onClick={() => runAnalyze(async () => ({ text }))}
          >
            {t('analyzeText')}
          </button>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <button
            type="button"
            className="btn-primary w-full sm:w-auto"
            disabled={loading}
            onClick={() => runAnalyze(async () => ({ text: SAMPLE_TEXT }))}
          >
            {t('sample')}
          </button>
        </div>
      </div>

      {loading && <Loader text={t('loadingAnalyze')} />}
      {error && <ErrorBox message={error} onRetry={retry} />}
      {lecture && !loading && <Results lecture={lecture} onNext={onNext} />}
    </section>
  );
}

function Results({ lecture, onNext }) {
  const { t } = useI18n();
  const { overview = {}, glossary = [], sections = [] } = lecture;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="card space-y-4">
        <h2 className="text-lg font-bold text-indigo-700 sm:text-xl">{t('bigPicture')}</h2>
        <h3 className="text-base font-bold text-slate-900 sm:text-lg">{lecture.title}</h3>
        <p className="leading-7 sm:leading-8">{renderInline(overview.summary)}</p>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-indigo-50 p-4">
            <p className="mb-1 font-semibold text-indigo-800">{t('whyMatters')}</p>
            <p className="text-sm leading-7 sm:text-base">{renderInline(overview.importance)}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4">
            <p className="mb-2 font-semibold text-emerald-800">{t('objectives')}</p>
            <ul className="list-disc space-y-1 ps-5 text-sm leading-7 sm:text-base">
              {(overview.objectives || []).map((o, i) => <li key={i}>{renderInline(o)}</li>)}
            </ul>
          </div>
        </div>

        <div>
          <p className="mb-2 font-semibold">{t('path')}</p>
          <ol className="space-y-2">
            {sections.map((s, i) => (
              <li key={i} className="flex gap-3 rounded-xl bg-slate-50 p-3 text-sm leading-6 sm:text-base">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <span>
                  <span className="font-semibold">{s.title}</span>
                  <span className="text-slate-600"> — {s.summary}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-4 text-lg font-bold text-indigo-700 sm:text-xl">{t('glossary')}</h2>

        <div className="grid gap-3 md:hidden">
          {glossary.map((g, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-indigo-700" dir="ltr">{g.en}</span>
                <span className="text-sm font-semibold text-slate-700">{g.ar}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">{g.meaning}</p>
            </div>
          ))}
        </div>

        <div className="table-scroll hidden md:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 text-start">English</th>
                <th className="p-2 text-start">{t('translation')}</th>
                <th className="p-2 text-start">{t('meaning')}</th>
              </tr>
            </thead>
            <tbody>
              {glossary.map((g, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2 font-semibold text-indigo-700" dir="ltr">{g.en}</td>
                  <td className="p-2">{g.ar}</td>
                  <td className="p-2 leading-7">{g.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-stretch sm:justify-end">
        <button type="button" className="btn-primary w-full sm:w-auto" onClick={onNext}>
          {t('startProfessor')}
        </button>
      </div>
    </div>
  );
}