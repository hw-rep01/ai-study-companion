import { LANGS, useI18n } from '../lib/i18n.jsx';

export default function LangSwitcher() {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('language')}
      className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm"
    >
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
          className={`h-8 rounded-full px-3 text-xs font-semibold transition sm:text-sm ${
            lang === l.code
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}