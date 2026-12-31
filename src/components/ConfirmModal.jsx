import React from 'react';
import ModalDialog from './ModalDialog';
import { Button } from './ui';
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
  if (!open) return null;

  const resolvedTone = tone || (destructive ? 'danger' : 'primary');

  return (
    <ModalDialog
      open={open}
      onClose={onCancel}
      ariaLabelledBy="confirm-modal-title"
      maxWidthClass="max-w-sm"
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
        <div className="px-5 py-3.5 bg-slate-950/50 border-t border-slate-800/80 flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          {secondaryLabel && onSecondary && (
            <Button variant="secondary" onClick={onSecondary}>
              {secondaryLabel}
            </Button>
          )}
          <Button variant={resolvedTone} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
