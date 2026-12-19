import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react'
import { formatRupiah } from '../../lib/format'

const QUICK_CASH = [50000, 100000, 200000, 500000]

export default function PembayaranModal({
  totalHarga,
  submitting,
  errorMsg,
  onClose,
  onConfirmPay,
}) {
  const [metode, setMetode] = useState('tunai')
  const [jumlahBayar, setJumlahBayar] = useState(totalHarga)
  const [buktiPembayaranFile, setBuktiPembayaranFile] = useState(null)

  useEffect(() => {
    setBuktiPembayaranFile(null)
  }, [metode])

  const kembalian =
    metode === 'tunai' ? Math.max(0, Number(jumlahBayar) - totalHarga) : 0
  const kurangTunai = metode === 'tunai' && Number(jumlahBayar) < totalHarga

  const handleSubmit = (e) => {
    e.preventDefault()
    if (kurangTunai || submitting) return
    if (metode !== 'tunai' && !buktiPembayaranFile) return
    onConfirmPay({
      metodeBayar: metode,
      jumlahBayar: metode === 'tunai' ? Number(jumlahBayar) : totalHarga,
      kembalian,
      buktiPembayaranFile,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pembayaran-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl rounded-2xl border border-[#E4DDE4] bg-white p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#E4DDE4] pb-4">
          <div>
            <h2 id="pembayaran-title" className="text-xl font-bold text-[#1F1A1F]">
              Pembayaran
            </h2>
            <p className="text-sm text-[#5A4B5A]">
              Pilih metode pembayaran dan konfirmasi transaksi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E4DDE4] px-4 text-base font-medium text-[#1F1A1F] hover:bg-[#F6F3F6]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span>Tutup</span>
          </button>
        </div>

        {/* Total Tagihan */}
        <div className="rounded-xl bg-[#FAF7F2] p-4 text-center">
          <p className="text-sm font-medium text-[#4E5968]">Total Tagihan</p>
          <p className="mt-1 text-3xl font-bold text-[#1B263B]">
            {formatRupiah(totalHarga)}
          </p>
        </div>

        {/* Metode Bayar */}
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setMetode('tunai')}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border p-2 text-sm font-semibold ${
              metode === 'tunai'
                ? 'border-[#1B263B] bg-[#1B263B] text-white'
                : 'border-[#D9D2C5] bg-white text-[#1B263B] hover:bg-[#FAF7F2]'
            }`}
          >
            <Banknote className="h-5 w-5" aria-hidden="true" />
            <span>Tunai</span>
          </button>

          <button
            type="button"
            onClick={() => setMetode('qris')}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border p-2 text-sm font-semibold ${
              metode === 'qris'
                ? 'border-[#1B263B] bg-[#1B263B] text-white'
                : 'border-[#D9D2C5] bg-white text-[#1B263B] hover:bg-[#FAF7F2]'
            }`}
          >
            <QrCode className="h-5 w-5" aria-hidden="true" />
            <span>QRIS</span>
          </button>

          <button
            type="button"
            onClick={() => setMetode('transfer')}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border p-2 text-sm font-semibold ${
              metode === 'transfer'
                ? 'border-[#1B263B] bg-[#1B263B] text-white'
                : 'border-[#D9D2C5] bg-white text-[#1B263B] hover:bg-[#FAF7F2]'
            }`}
          >
            <Smartphone className="h-5 w-5" aria-hidden="true" />
            <span>Transfer / E-Wallet</span>
          </button>
        </div>

        {/* Detail sesuai metode */}
        {metode === 'tunai' ? (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-[#1F1A1F]">
              Uang Diterima (Rp)
            </label>
            <input
              type="number"
              min="0"
              step="1000"
              value={jumlahBayar}
              onChange={(e) =>
                setJumlahBayar(Math.max(0, parseInt(e.target.value || '0', 10)))
              }
              className="min-h-[52px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-4 text-xl font-bold text-[#1F1A1F] focus:border-[#7B2D6B] focus:bg-white focus:outline-none"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setJumlahBayar(totalHarga)}
                className={`min-h-[48px] rounded-xl border px-3.5 text-sm font-semibold ${
                  Number(jumlahBayar) === Number(totalHarga)
                    ? 'border-[#7B2D6B] bg-[#FAF4F9] text-[#7B2D6B]'
                    : 'border-[#E4DDE4] bg-white text-[#1F1A1F] hover:bg-[#F6F3F6]'
                }`}
              >
                Uang Pas
              </button>
              {QUICK_CASH.map((nom) => (
                <button
                  key={nom}
                  type="button"
                  onClick={() => setJumlahBayar(nom)}
                  className={`min-h-[48px] rounded-xl border px-3.5 text-sm font-semibold ${
                    Number(jumlahBayar) === Number(nom)
                      ? 'border-[#7B2D6B] bg-[#FAF4F9] text-[#7B2D6B]'
                      : 'border-[#E4DDE4] bg-white text-[#1F1A1F] hover:bg-[#F6F3F6]'
                  }`}
                >
                  {formatRupiah(nom)}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#DCF5E5] px-4 py-3 text-[#0B6B35]">
              <span className="text-base font-medium">Kembalian</span>
              <span className="text-xl font-bold">{formatRupiah(kembalian)}</span>
            </div>

            {kurangTunai && (
              <div className="flex items-center gap-2 rounded-xl bg-[#FDE4E1] p-3 text-sm font-medium text-[#B3261E]">
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  Uang tunai masih kurang{' '}
                  {formatRupiah(totalHarga - Number(jumlahBayar))}.
                </span>
              </div>
            )}
          </div>
        ) : metode === 'qris' ? (
          <div className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-4 space-y-3">
            <div className="text-center space-y-2">
              <QrCode className="mx-auto h-16 w-16 text-[#7B2D6B]" aria-hidden="true" />
              <p className="text-base font-semibold text-[#1F1A1F]">Konfirmasi pembayaran QRIS</p>
              <p className="text-sm text-[#5A4B5A]">Pastikan pembayaran sebesar <span className="font-semibold text-[#1F1A1F]">{formatRupiah(totalHarga)}</span> sudah masuk.</p>
            </div>
            <label className="block space-y-1.5 text-left">
              <span className="text-sm font-semibold text-[#1F1A1F]">Bukti pembayaran <span className="text-[#B3261E]">*</span></span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={(e) => setBuktiPembayaranFile(e.target.files?.[0] || null)}
                className="block min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3 py-2 text-sm text-[#1F1A1F]"
              />
              <span className="block text-xs text-[#756875]">Upload foto/screenshot bukti pembayaran. JPG, PNG, atau WEBP, maksimal 5 MB.</span>
            </label>
            {buktiPembayaranFile && <p className="text-xs font-medium text-[#0B6B35]">Bukti dipilih: {buktiPembayaranFile.name}</p>}
          </div>
        ) : (
          <div className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-4 space-y-3">
            <div>
              <p className="text-base font-semibold text-[#1F1A1F]">Konfirmasi Transfer / E-Wallet</p>
              <p className="mt-1 text-sm text-[#5A4B5A]">Periksa pembayaran sebesar <span className="font-semibold text-[#1F1A1F]">{formatRupiah(totalHarga)}</span> sebelum menyelesaikan transaksi.</p>
            </div>
            <label className="block space-y-1.5 text-left">
              <span className="text-sm font-semibold text-[#1F1A1F]">Bukti pembayaran <span className="text-[#B3261E]">*</span></span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={(e) => setBuktiPembayaranFile(e.target.files?.[0] || null)}
                className="block min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3 py-2 text-sm text-[#1F1A1F]"
              />
              <span className="block text-xs text-[#756875]">Upload foto/screenshot bukti transfer atau e-wallet. JPG, PNG, atau WEBP, maksimal 5 MB.</span>
            </label>
            {buktiPembayaranFile && <p className="text-xs font-medium text-[#0B6B35]">Bukti dipilih: {buktiPembayaranFile.name}</p>}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-[#FDE4E1] p-3.5 text-sm text-[#B3261E]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="font-medium">{errorMsg}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={kurangTunai || submitting}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white hover:bg-[#263552] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <span>
            {submitting ? 'Menyimpan Transaksi...' : 'Selesaikan Pembayaran'}
          </span>
        </button>
      </form>
    </div>
  )
}
