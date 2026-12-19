import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  danger = false,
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
      <div className="w-full max-w-md rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                danger
                  ? 'bg-[#FDE4E1] text-[#B3261E]'
                  : 'bg-[#FFEFD0] text-[#7A4300]'
              }`}
            >
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2
              id="confirm-dialog-title"
              className="text-lg font-semibold text-[#1B263B]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-[48px] items-center gap-1 rounded-xl px-3 text-sm font-medium text-[#4E5968] hover:bg-[#FAF7F2]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Tutup</span>
          </button>
        </div>

        <p className="mt-4 text-base leading-relaxed text-[#4E5968]">
          {message}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-white px-5 text-base font-medium text-[#1B263B] hover:bg-[#FAF7F2]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[48px] rounded-xl px-5 text-base font-semibold text-white ${
              danger
                ? 'bg-[#B3261E] hover:bg-[#931F18]'
                : 'bg-[#1B263B] hover:bg-[#263552]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
