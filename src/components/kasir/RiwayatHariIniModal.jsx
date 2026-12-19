import { useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react'
import { formatMeter, formatRupiah } from '../../lib/format'
import { ajukanVoidRetur } from '../../lib/kasirService'

export default function RiwayatHariIniModal({
  transactions,
  loading,
  onClose,
  onRefresh,
  onPrintReceipt,
}) {
  const [voidTarget, setVoidTarget] = useState(null)
  const [jenis, setJenis] = useState('void')
  const [alasan, setAlasan] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmitVoid = async (e) => {
    e.preventDefault()
    if (!voidTarget || submitting) return
    if (!alasan.trim()) {
      setErrorMsg('Alasan pengajuan void/retur wajib diisi.')
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    try {
      await ajukanVoidRetur({
        transaksiId: voidTarget.id,
        jenis,
        alasan,
      })
      setVoidTarget(null)
      setAlasan('')
      await onRefresh()
    } catch (err) {
      setErrorMsg(
        err.message ||
          'Gagal mengirim pengajuan void/retur. Periksa kembali alasan dan koneksi Anda.'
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
      aria-labelledby="riwayat-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl border border-[#E4DDE4] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E4DDE4] pb-4">
          <div>
            <h2 id="riwayat-title" className="text-xl font-bold text-[#1F1A1F]">
              Riwayat Transaksi Hari Ini
            </h2>
            <p className="text-sm text-[#5A4B5A]">
              Lihat struk atau ajukan void/retur ke Admin dengan alasan wajib.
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

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-xl border border-[#E4DDE4] bg-[#F6F3F6]"
                />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4DDE4] bg-[#F6F3F6] p-8 text-center">
              <p className="text-base font-semibold text-[#1F1A1F]">
                Belum ada transaksi hari ini
              </p>
              <p className="mt-1 text-sm text-[#5A4B5A]">
                Transaksi yang sudah selesai akan muncul di daftar ini.
              </p>
            </div>
          ) : (
            transactions.map((trx) => {
              const items = trx.transaksi_item || []
              const waktu = new Date(trx.created_at).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              })
              const isVoidPending = trx.status === 'void_diajukan'
              const isCancelled = trx.status === 'dibatalkan'

              return (
                <div
                  key={trx.id}
                  className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-[#1F1A1F]">
                          {trx.nomor_transaksi}
                        </span>
                        <span className="text-sm text-[#5A4B5A]">• {waktu}</span>
                        <span className="rounded-lg bg-white px-2.5 py-0.5 text-xs font-semibold uppercase text-[#7B2D6B]">
                          {trx.metode_bayar}
                        </span>
                        {trx.nama_pelanggan && (
                          <span className="text-sm text-[#4A3B4A]">
                            • {trx.nama_pelanggan}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-2 text-sm text-[#4A3B4A]">
                        {items.map((it, idx) => (
                          <span
                            key={idx}
                            className="rounded-lg bg-white px-2.5 py-1"
                          >
                            {it.kain?.nama || 'Kain'}{' '}
                            {it.warna_lot?.nama_warna
                              ? `(${it.warna_lot.nama_warna})`
                              : ''}{' '}
                            — {formatMeter(it.jumlah_meter)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      <span className="text-lg font-bold text-[#7B2D6B]">
                        {formatRupiah(trx.total_harga)}
                      </span>

                      {isCancelled ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDE4E1] px-2.5 py-1 text-sm font-semibold text-[#B3261E]">
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Dibatalkan</span>
                        </span>
                      ) : isVoidPending ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFEFD0] px-2.5 py-1 text-sm font-semibold text-[#7A4300]">
                          <Clock className="h-4 w-4" aria-hidden="true" />
                          <span>Menunggu Persetujuan Admin</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#DCF5E5] px-2.5 py-1 text-sm font-semibold text-[#0B6B35]">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Selesai</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-[#E4DDE4] pt-3">
                    <button
                      type="button"
                      onClick={() => onPrintReceipt(trx)}
                      className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E4DDE4] bg-white px-4 text-sm font-semibold text-[#1F1A1F] hover:bg-[#FAF4F9]"
                    >
                      <Printer className="h-4 w-4" aria-hidden="true" />
                      <span>Lihat / Cetak Struk</span>
                    </button>

                    {trx.status === 'selesai' && (
                      <button
                        type="button"
                        onClick={() => {
                          setVoidTarget(trx)
                          setJenis('void')
                          setAlasan('')
                          setErrorMsg('')
                        }}
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#F3B8B2] bg-[#FDE4E1] px-4 text-sm font-semibold text-[#B3261E] hover:bg-[#FAD2CD]"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Ajukan Void / Retur</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Form Pengajuan Void / Retur */}
        {voidTarget && (
          <form
            onSubmit={handleSubmitVoid}
            className="mt-4 rounded-xl border border-[#F3B8B2] bg-[#FFF8F7] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#B3261E]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                <h3 className="text-base font-bold">
                  Ajukan Void / Retur — {voidTarget.nomor_transaksi}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="text-sm font-semibold text-[#5A4B5A] hover:underline"
              >
                Batal
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-semibold text-[#1F1A1F]">
                  Jenis Pengajuan
                </label>
                <select
                  value={jenis}
                  onChange={(e) => setJenis(e.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-white px-3 text-base text-[#1F1A1F]"
                >
                  <option value="void">Void (Salah Input / Batal)</option>
                  <option value="retur">Retur Kain Pelanggan</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#1F1A1F]">
                  Alasan Wajib Diisi
                </label>
                <input
                  type="text"
                  required
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  placeholder="Contoh: Salah pilih warna kain, pelanggan batal beli"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-white px-3.5 text-base text-[#1F1A1F]"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-sm font-medium text-[#B3261E]">{errorMsg}</p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] rounded-xl bg-[#1B263B] px-5 text-base font-semibold text-white hover:bg-[#263552] disabled:opacity-50"
              >
                {submitting ? 'Mengirim...' : 'Kirim Pengajuan ke Admin'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
