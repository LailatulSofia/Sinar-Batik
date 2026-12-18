import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E4DDE4] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFEFD0] text-[#7A4300]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2
              id="confirm-dialog-title"
              className="text-lg font-semibold text-[#1F1A1F]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-[48px] items-center gap-1 rounded-xl px-3 text-sm font-medium text-[#5A4B5A] hover:bg-[#F6F3F6]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Tutup</span>
          </button>
        </div>

        <p className="mt-4 text-base leading-relaxed text-[#4A3B4A]">
          {message}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-xl border border-[#E4DDE4] bg-white px-5 text-base font-medium text-[#1F1A1F] hover:bg-[#F6F3F6]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] rounded-xl bg-[#7B2D6B] px-5 text-base font-semibold text-white hover:bg-[#642357]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
