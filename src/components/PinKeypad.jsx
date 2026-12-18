import { Delete, RotateCcw } from 'lucide-react'

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

export default function PinKeypad({
  pin,
  onDigit,
  onBackspace,
  onClear,
  disabled = false,
  maxLength = 6,
}) {
  return (
    <div className="space-y-4">
      {/* Indikator PIN 4-6 angka */}
      <div
        className="flex items-center justify-center gap-3 rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-4 py-4"
        aria-label={`PIN terisi ${pin.length} dari ${maxLength} angka`}
      >
        {Array.from({ length: maxLength }).map((_, idx) => {
          const filled = idx < pin.length
          const isOptional = idx >= 4
          return (
            <div
              key={idx}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border text-lg font-semibold transition-colors ${
                filled
                  ? 'border-[#7B2D6B] bg-[#7B2D6B] text-white'
                  : isOptional
                    ? 'border-dashed border-[#CBBCC9] bg-white/70 text-[#6B5B6B]'
                    : 'border-[#E4DDE4] bg-white text-[#6B5B6B]'
              }`}
            >
              {filled ? '•' : ''}
            </div>
          )
        })}
      </div>

      {/* Papan angka besar (tombol >= 48px) */}
      <div className="grid grid-cols-3 gap-3">
        {DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled || pin.length >= maxLength}
            onClick={() => onDigit(digit)}
            className="min-h-[56px] rounded-xl border border-[#E4DDE4] bg-white text-2xl font-semibold text-[#1F1A1F] shadow-xs transition hover:border-[#7B2D6B] hover:bg-[#FAF6FA] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled || pin.length === 0}
          onClick={onClear}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#E4DDE4] bg-white px-3 text-base font-medium text-[#4A3B4A] transition hover:border-[#7B2D6B] hover:bg-[#FAF6FA] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-5 w-5" aria-hidden="true" />
          <span>Ulang</span>
        </button>

        <button
          type="button"
          disabled={disabled || pin.length >= maxLength}
          onClick={() => onDigit('0')}
          className="min-h-[56px] rounded-xl border border-[#E4DDE4] bg-white text-2xl font-semibold text-[#1F1A1F] shadow-xs transition hover:border-[#7B2D6B] hover:bg-[#FAF6FA] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled || pin.length === 0}
          onClick={onBackspace}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-[#E4DDE4] bg-white px-3 text-base font-medium text-[#4A3B4A] transition hover:border-[#7B2D6B] hover:bg-[#FAF6FA] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Delete className="h-5 w-5" aria-hidden="true" />
          <span>Hapus</span>
        </button>
      </div>
    </div>
  )
}
