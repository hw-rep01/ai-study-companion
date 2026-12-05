import { useState } from 'react';
import { api } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import Blocks from './Blocks.jsx';
import MindMap from './MindMap.jsx';
import Loader from './Loader.jsx';
import ErrorBox from './ErrorBox.jsx';

export default function StageCapsule({ lecture }) {
  const { t } = useI18n();
  const [tab, setTab] = useState('summary');
  const [capsule, setCapsule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setCapsule(await api.capsule({ lectureText: lecture.lectureText }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    ['summary', t('summary')],
    ['map', t('mindMap')],
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          {tabs.map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === k
                  ? 'bg-indigo-600 text-white shadow'
                  : 'border border-slate-300 bg-white hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'summary' && capsule && (
          <button type="button" className="btn-ghost" onClick={() => window.print()}>
            {t('print')}
          </button>
        )}
      </div>

      {tab === 'summary' && (
        <>
          {!capsule && !loading && (
            <button type="button" className="btn-primary w-full sm:w-auto" onClick={load}>
              {t('createCapsule')}
            </button>
          )}
          {loading && <Loader text={t('loadingCapsule')} />}
          {error && <ErrorBox message={error} onRetry={load} />}
          {capsule && (
            <div className="print-area card space-y-8">
              <h2 className="text-xl font-bold sm:text-2xl">{lecture.title}</h2>
              {capsule.sections.map((s, i) => (
                <section key={i} className="space-y-3">
                  <h3 className="border-b pb-1 text-lg font-bold text-indigo-700">{s.title}</h3>
                  <Blocks blocks={s.blocks} />
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'map' && <MindMap root={lecture.mindmap} />}
    </div>
  );
}