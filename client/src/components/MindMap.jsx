import { useState } from 'react';
import { useI18n } from '../lib/i18n.jsx';

const STYLES = [
  'bg-indigo-600 text-white',
  'bg-emerald-100 text-emerald-800 border border-emerald-300',
  'bg-white text-slate-700 border border-slate-300',
];

function Node({ node, depth = 0 }) {
  const [open, setOpen] = useState(depth < 2);
  const hasChildren = node.children?.length > 0;

  return (
    <div className="flex items-center gap-6">
      <button
        type="button"
        aria-expanded={hasChildren ? open : undefined}
        onClick={() => hasChildren && setOpen((o) => !o)}
        className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold shadow-sm ${STYLES[Math.min(depth, 2)]}`}
      >
        {node.label}
        {hasChildren && <span className="ms-2 text-xs opacity-70">{open ? '−' : '+'}</span>}
      </button>
      {hasChildren && open && (
        <div className="flex flex-col gap-3">
          {node.children.map((c, i) => (
            <Node key={i} node={c} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MindMap({ root }) {
  const { t } = useI18n();
  const [zoom, setZoom] = useState(1);
  const clamp = (v) => Math.min(1.6, Math.max(0.5, +v.toFixed(1)));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => setZoom((z) => clamp(z + 0.1))}>
          {t('zoomIn')}
        </button>
        <button type="button" className="btn-ghost" onClick={() => setZoom((z) => clamp(z - 0.1))}>
          {t('zoomOut')}
        </button>
        <button type="button" className="btn-ghost" onClick={() => setZoom(1)}>
          {t('resetZoom')}
        </button>
      </div>
      <div className="overflow-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div
          className="min-w-max origin-top-start transition-transform"
          style={{ transform: `scale(${zoom})` }}
        >
          {root ? <Node node={root} /> : <p>{t('noMindMap')}</p>}
        </div>
      </div>
    </div>
  );
}