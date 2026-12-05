import { useI18n } from '../lib/i18n.jsx';

export default function ErrorBox({ message, onRetry }) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
    >
      <span className="leading-7">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost border-red-300 text-red-700">
          {t('retry')}
        </button>
      )}
    </div>
  );
}