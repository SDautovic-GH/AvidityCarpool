import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  secondaryLabel = '',
  cancelLabel = 'Cancel',
  destructive = true,
  tone,
  onConfirm,
  onSecondary,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const resolvedTone = tone || (destructive ? 'danger' : 'primary');
  const confirmBtnCls =
    resolvedTone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-500 text-white'
      : resolvedTone === 'warning'
        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
        : 'bg-blue-600 hover:bg-blue-500 text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      onClick={(e) => e.target === e.currentTarget && onCancel?.()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-800/80">
          <h2 id="confirm-modal-title" className="text-lg font-bold text-slate-100 leading-snug">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 -mr-1 -mt-0.5 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {message && (
          <p className="px-5 py-4 text-base text-slate-300 leading-relaxed">{message}</p>
        )}
        <div className="px-5 py-3.5 bg-slate-950/50 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-full text-[15px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="px-3.5 py-2 rounded-full text-[15px] font-semibold bg-slate-700/85 hover:bg-slate-700 text-slate-100 transition whitespace-nowrap"
            >
              {secondaryLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-full text-[15px] font-semibold transition whitespace-nowrap ${confirmBtnCls}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
