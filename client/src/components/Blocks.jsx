import { useI18n } from '../lib/i18n.jsx';
// يحوّل **المصطلح** إلى تمييز بصري
export const renderInline = (text = '') =>
  String(text)
    .split(/(\*\*.+?\*\*)/g)
    .map((part, i) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
        <mark key={i} className="rounded bg-amber-100 px-1 font-semibold text-slate-900">
          {part.slice(2, -2)}
        </mark>
      ) : (
        <span key={i}>{part}</span>
      )
    );

export default function Blocks({ blocks = [] }) {
  const { t } = useI18n();
  return (
    <div className="space-y-4 leading-8">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h':
            return <h3 key={i} className="pt-2 text-lg font-bold text-indigo-700">{renderInline(b.text)}</h3>;
          case 'ul':
            return (
              <ul key={i} className="list-disc space-y-1 ps-6">
                {(b.items || []).map((it, j) => <li key={j}>{renderInline(it)}</li>)}
              </ul>
            );
          case 'analogy':
            return (
              <div key={i} className="rounded-xl border-s-4 border-emerald-500 bg-emerald-50 p-4">
                <span className="font-bold text-emerald-700">{t('analogy')}: </span>
                {renderInline(b.text)}
              </div>
            );
          case 'table':
            return (
              <div key={i} className="table-scroll">
                <table className="w-full min-w-[32rem] border text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      {(b.headers || []).map((h, j) => (
                        <th key={j} className="border p-2 text-start">{renderInline(h)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(b.rows || []).map((r, j) => (
                      <tr key={j}>
                        {r.map((c, k) => <td key={k} className="border p-2 align-top">{renderInline(c)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          default:
            return <p key={i} className="whitespace-pre-line">{renderInline(b.text)}</p>;
        }
      })}
    </div>
  );
}