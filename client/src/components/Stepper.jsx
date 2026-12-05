import { useI18n } from '../lib/i18n.jsx';

const KEYS = ['step1', 'step2', 'step3', 'step4'];

export default function Stepper({ current, onSelect, locked }) {
  const { t } = useI18n();
  const progress = ((current - 1) / (KEYS.length - 1)) * 100;

  return (
    <nav className="border-t border-slate-100 bg-white/70 backdrop-blur-md">
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-4 sm:py-4">
        <div
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="relative mb-3 h-1 rounded-full bg-slate-200"
        >
          <div
            className="absolute inset-y-0 start-0 rounded-full bg-gradient-to-r from-emerald-400 to-indigo-600 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {KEYS.map((key, i) => {
            const id = i + 1;
            const done = id < current;
            const active = id === current;
            const disabled = locked && id > 1;

            return (
              <li key={key}>
                <button
                  type="button"
                  disabled={disabled}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => onSelect(id)}
                  className={`flex min-h-11 w-full items-center gap-2 rounded-2xl px-2.5 py-2 text-start transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                    active
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                      : done
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      active
                        ? 'bg-white text-indigo-700'
                        : done
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {done ? '✓' : id}
                  </span>
                  <span className="text-sm font-semibold leading-tight">{t(key)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}