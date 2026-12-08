'use client';

import { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = '';
    if (open) onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="tm-dialog m-auto w-[min(28rem,calc(100dvw-2rem))] rounded-[20px] border border-[#2C0054]/15 bg-white p-[24px] text-[#060000] shadow-2xl"
    >
      <div className="flex items-start gap-[14px]">
        <span className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle aria-hidden="true" className="h-[20px] w-[20px]" />
        </span>
        <div>
          <h1 id={titleId} className="text-lg font-bold text-[#2C0054]">
            {title}
          </h1>
          <p className="mt-[6px] text-sm leading-relaxed text-[#5a5a72]">{description}</p>
        </div>
      </div>

      <div className="mt-[24px] flex items-center justify-end gap-[10px]">
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onCancel}
          className="min-h-[42px] cursor-pointer rounded-[12px] border border-[#2C0054]/15 bg-white px-[16px] py-[8px] text-sm font-semibold text-[#2C0054] transition-colors hover:bg-[#f7f5f8] focus-visible:outline-2 focus-visible:outline-[#2C0054] disabled:opacity-60"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="min-h-[42px] cursor-pointer rounded-[12px] bg-red-600 px-[16px] py-[8px] text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-red-600 disabled:opacity-60"
        >
          {busy ? 'Eliminando...' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
