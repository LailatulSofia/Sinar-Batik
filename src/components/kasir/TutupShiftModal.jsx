import { useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, LogOut, X } from 'lucide-react'
import { formatRupiah } from '../../lib/format'
import { simpanTutupShift } from '../../lib/kasirService'
import ConfirmDialog from '../ConfirmDialog'

export default function TutupShiftModal({
  user,
  transactions,
  onClose,
  onLogout,
}) {
  const [kasAwal, setKasAwal] = useState(200000)
  const [kasFisikAkhir, setKasFisikAkhir] = useState(200000)
  const [catatan, setCatatan] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const totals = useMemo(() => {
    const validTrx = transactions.filter((t) => t.status !== 'dibatalkan')
    let tunai = 0
    let qris = 0
    let transfer = 0

    validTrx.forEach((t) => {
      const amt = Number(t.total_harga) || 0
      if (t.metode_bayar === 'tunai') tunai += amt
      else if (t.metode_bayar === 'qris') qris += amt
      else transfer += amt
    })

    return {
      count: validTrx.length,
      tunai,
      qris,
      transfer,
      grandTotal: tunai + qris + transfer,
    }
  }, [transactions])

  const kasSeharusnya = Number(kasAwal || 0) + totals.tunai
  const selisihKas = Number(kasFisikAkhir || 0) - kasSeharusnya

  const handleConfirmCloseShift = async () => {
    setConfirmOpen(false)
    setSubmitting(true)
    setErrorMsg('')
    try {
      await simpanTutupShift({
        kasirId: user.id,
        kasirNama: user.nama,
        kasAwal: Number(kasAwal || 0),
        totalTunai: totals.tunai,
        totalQris: totals.qris,
        totalTransfer: totals.transfer,
        kasFisikAkhir: Number(kasFisikAkhir || 0),
        selisihKas,
        catatan,
      })
      onLogout()
    } catch (err) {
      setErrorMsg(
        err.message ||
          'Gagal menyimpan laporan tutup shift. Periksa koneksi internet Anda.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutup-shift-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E4DDE4] bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#E4DDE4] pb-4">
          <div>
            <h2 id="tutup-shift-title" className="text-xl font-bold text-[#1F1A1F]">
              Tutup Shift Kasir
            </h2>
            <p className="text-sm text-[#5A4B5A]">
              Rekap penjualan {user.nama} hari ini ({totals.count} transaksi).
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

        {/* Ringkasan per Metode */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-3.5">
            <p className="text-sm text-[#5A4B5A]">Total Tunai</p>
            <p className="mt-1 text-lg font-bold text-[#1F1A1F]">
              {formatRupiah(totals.tunai)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-3.5">
            <p className="text-sm text-[#5A4B5A]">Total QRIS</p>
            <p className="mt-1 text-lg font-bold text-[#1F1A1F]">
              {formatRupiah(totals.qris)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-3.5">
            <p className="text-sm text-[#5A4B5A]">Transfer / E-Wallet</p>
            <p className="mt-1 text-lg font-bold text-[#1F1A1F]">
              {formatRupiah(totals.transfer)}
            </p>
          </div>
        </div>

        {/* Input Kas Awal & Kas Fisik Akhir */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-[#1F1A1F]">
              Kas Awal di Laci (Rp)
            </label>
            <input
              type="number"
              min="0"
              step="5000"
              value={kasAwal}
              onChange={(e) =>
                setKasAwal(Math.max(0, parseInt(e.target.value || '0', 10)))
              }
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-3.5 text-base font-semibold text-[#1F1A1F]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1F1A1F]">
              Hitung Kas Fisik Akhir (Rp)
            </label>
            <input
              type="number"
              min="0"
              step="5000"
              value={kasFisikAkhir}
              onChange={(e) =>
                setKasFisikAkhir(
                  Math.max(0, parseInt(e.target.value || '0', 10))
                )
              }
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-3.5 text-base font-semibold text-[#1F1A1F]"
            />
          </div>
        </div>

        {/* Perhitungan Selisih Kas */}
        <div className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-4 space-y-2">
          <div className="flex justify-between text-sm text-[#5A4B5A]">
            <span>Kas Seharusnya (Kas Awal + Penjualan Tunai)</span>
            <span className="font-semibold text-[#1F1A1F]">
              {formatRupiah(kasSeharusnya)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E4DDE4] pt-2">
            <span className="text-base font-semibold text-[#1F1A1F]">
              Selisih Kas
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-base font-bold ${
                selisihKas === 0
                  ? 'bg-[#DCF5E5] text-[#0B6B35]'
                  : selisihKas > 0
                    ? 'bg-[#FFEFD0] text-[#7A4300]'
                    : 'bg-[#FDE4E1] text-[#B3261E]'
              }`}
            >
              {selisihKas === 0 ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {selisihKas === 0
                  ? 'Pas (Rp 0)'
                  : `${selisihKas > 0 ? '+' : ''}${formatRupiah(selisihKas)}`}
              </span>
            </span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1F1A1F]">
            Catatan Shift (opsional)
          </label>
          <input
            type="text"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Misal: ada uang kembalian pecahan kecil kurang"
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-3.5 text-base text-[#1F1A1F]"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-[#FDE4E1] p-3.5 text-sm font-medium text-[#B3261E]"
          >
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={() => setConfirmOpen(true)}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white hover:bg-[#263552] disabled:opacity-50"
        >
          <LogOut className="h-5 w-5" aria-hidden="true" />
          <span>{submitting ? 'Menyimpan...' : 'Tutup Shift & Keluar'}</span>
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Simpan Laporan & Tutup Shift?"
        message={`Total penjualan hari ini ${formatRupiah(
          totals.grandTotal
        )} dengan selisih kas ${formatRupiah(
          selisihKas
        )}. Anda akan keluar ke layar Login setelah menutup shift.`}
        confirmLabel="Ya, Tutup Shift & Keluar"
        onConfirm={handleConfirmCloseShift}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
