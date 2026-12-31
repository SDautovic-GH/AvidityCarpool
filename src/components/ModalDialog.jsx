import React, { useEffect, useRef } from 'react';

export default function ModalDialog({
  open = true,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  maxWidthClass = 'max-w-md',
  children,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose?.();
      }}
      className={`fixed inset-0 m-auto p-0 w-[calc(100%-2rem)] ${maxWidthClass} max-h-[90dvh] bg-transparent border-0 overflow-hidden rounded-2xl shadow-2xl`}
    >
      {children}
    </dialog>
  );
}
