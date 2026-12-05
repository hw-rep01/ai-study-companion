import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { renderInline } from './Blocks.jsx';
import { useI18n } from '../lib/i18n.jsx';

export default function AskProfessor({ lectureText }) {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, loading]);

  const ask = async () => {
    const question = q.trim();
    if (!question || loading) return;
    setQ('');
    setMsgs((m) => [...m, { role: 'student', text: question }]);
    setLoading(true);
    try {
      const r = await api.ask({ lectureText, question });
      setMsgs((m) => [...m, { role: 'prof', text: r.answer }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'error', text: e.message }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card space-y-4">
      <h2 className="font-bold text-indigo-700">{t('askTitle')}</h2>

      {msgs.length > 0 && (
        <div ref={boxRef} className="max-h-72 space-y-3 overflow-y-auto pe-1">
          {msgs.map((m, i) => (
            <div
              key={i}
              className={`rounded-xl p-3 leading-7 ${
                m.role === 'student' ? 'bg-slate-100'
                : m.role === 'error' ? 'bg-red-50 text-red-700'
                : 'bg-indigo-50'
              }`}
            >
              <span className="font-semibold">
                {m.role === 'student' ? `${t('you')}: ` : m.role === 'prof' ? `${t('professor')}: ` : ''}
              </span>
              {renderInline(m.text)}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
              {t('thinking')}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && ask()}
          placeholder={t('askPlaceholder')}
          disabled={loading}
        />
        <button className="btn-primary whitespace-nowrap" disabled={loading || !q.trim()} onClick={ask}>
          {t('send')}
        </button>
      </div>
    </div>
  );
}