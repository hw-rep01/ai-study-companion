export default function Loader({ text }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl bg-white p-5 shadow-sm"
    >
      <div className="h-6 w-6 shrink-0 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      <span className="leading-7 text-slate-600">{text}</span>
    </div>
  );
}