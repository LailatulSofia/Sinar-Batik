import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Clock, Eye, Printer, RotateCcw, X } from 'lucide-react'
import { formatMeter, formatRupiah } from '../../lib/format'
import { ajukanVoidRetur } from '../../lib/kasirService'

function statusBadge(trx) {
  if (trx.status === 'dibatalkan') return <span className="inline-flex items-center gap-1 rounded-lg bg-[#FDE4E1] px-2.5 py-1 text-xs font-semibold text-[#B3261E]"><X className="h-3.5 w-3.5" />Dibatalkan</span>
  if (trx.status === 'void_diajukan') return <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFEFD0] px-2.5 py-1 text-xs font-semibold text-[#7A4300]"><Clock className="h-3.5 w-3.5" />Menunggu Persetujuan</span>
  return <span className="inline-flex items-center gap-1 rounded-lg bg-[#DCF5E5] px-2.5 py-1 text-xs font-semibold text-[#0B6B35]"><CheckCircle2 className="h-3.5 w-3.5" />Selesai</span>
}

export default function DaftarTransaksiKasir({ transactions, loading, onRefresh, onPrintReceipt }) {
  const [target, setTarget] = useState(null)
  const [detail, setDetail] = useState(null)
  const [jenis, setJenis] = useState('void')
  const [alasan, setAlasan] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const openRequest = (trx) => {
    setTarget(trx)
    setJenis('void')
    setAlasan('')
    setErrorMsg('')
  }

  const submitRequest = async (e) => {
    e.preventDefault()
    if (!target || submitting) return
    if (!alasan.trim()) return setErrorMsg('Alasan pengajuan wajib diisi.')
    setSubmitting(true)
    setErrorMsg('')
    try {
      await ajukanVoidRetur({ transaksiId: target.id, jenis, alasan })
      setTarget(null)
      await onRefresh()
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengirim pengajuan.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E6DFD3] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD3] px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#1B263B]">Daftar Transaksi</h2>
            <p className="mt-0.5 text-sm text-[#64748B]">Transaksi hari ini yang dibuat oleh kasir.</p>
          </div>
          <button type="button" onClick={onRefresh} className="min-h-[44px] rounded-xl border border-[#D9D2C5] px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]">Segarkan</button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[980px] w-full text-left text-sm">
            <thead className="bg-[#FAF7F2] text-xs uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-5 py-3 font-semibold">No. Transaksi</th>
                <th className="px-4 py-3 font-semibold">Waktu</th>
                <th className="px-4 py-3 font-semibold">Pelanggan</th>
                <th className="px-4 py-3 font-semibold">Pembayaran</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD3]">
              {loading ? (
                <tr><td colSpan="7" className="px-5 py-12 text-center text-sm text-[#64748B]">Memuat transaksi...</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan="7" className="px-5 py-12 text-center"><p className="font-semibold text-[#1B263B]">Belum ada transaksi hari ini</p><p className="mt-1 text-sm text-[#64748B]">Transaksi yang selesai akan muncul di sini.</p></td></tr>
              ) : transactions.map((trx) => (
                <tr key={trx.id} className="hover:bg-[#FCFAF7]">
                  <td className="px-5 py-4 font-semibold text-[#1B263B]">{trx.nomor_transaksi}</td>
                  <td className="px-4 py-4 text-[#475569]">{new Date(trx.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="px-4 py-4 text-[#475569]">{trx.nama_pelanggan || '-'}</td>
                  <td className="px-4 py-4 capitalize text-[#475569]">{trx.metode_bayar || '-'}</td>
                  <td className="px-4 py-4 text-right font-semibold text-[#1B263B]">{formatRupiah(trx.total_harga)}</td>
                  <td className="px-4 py-4">{statusBadge(trx)}</td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setDetail(trx)} title="Detail" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9D2C5] text-[#1B263B] hover:bg-[#FAF7F2]"><Eye className="h-4 w-4" /></button>
                      <button type="button" onClick={() => onPrintReceipt(trx)} title="Cetak struk" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9D2C5] text-[#1B263B] hover:bg-[#FAF7F2]"><Printer className="h-4 w-4" /></button>
                      {trx.status === 'selesai' && <button type="button" onClick={() => openRequest(trx)} title="Ajukan Void / Retur" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#F3B8B2] bg-[#FFF8F5] text-[#B3261E] hover:bg-[#FDE4E1]"><RotateCcw className="h-4 w-4" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] px-5 py-4">
              <div><h3 className="text-lg font-bold text-[#1B263B]">Detail Transaksi</h3><p className="text-sm text-[#64748B]">{detail.nomor_transaksi}</p></div>
              <button type="button" onClick={() => setDetail(null)} className="rounded-lg p-2 hover:bg-[#FAF7F2]"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4 p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><p className="text-xs text-[#64748B]">Pelanggan</p><p className="font-semibold text-[#1B263B]">{detail.nama_pelanggan || '-'}</p></div>
                <div><p className="text-xs text-[#64748B]">Pembayaran</p><p className="font-semibold capitalize text-[#1B263B]">{detail.metode_bayar}</p></div>
              </div>
              <div className="overflow-hidden rounded-xl border border-[#E6DFD3]"><table className="w-full text-sm"><thead className="bg-[#FAF7F2]"><tr><th className="px-3 py-2 text-left">Kain</th><th className="px-3 py-2 text-right">Jumlah</th><th className="px-3 py-2 text-right">Subtotal</th></tr></thead><tbody className="divide-y divide-[#E6DFD3]">{(detail.transaksi_item || []).map((it) => <tr key={it.id}><td className="px-3 py-3">{it.kain?.nama || 'Kain'}{it.warna_lot?.nama_warna ? ` — ${it.warna_lot.nama_warna}` : ''}</td><td className="px-3 py-3 text-right">{formatMeter(it.jumlah_meter)}</td><td className="px-3 py-3 text-right font-semibold">{formatRupiah(it.subtotal)}</td></tr>)}</tbody></table></div>
              <div className="flex items-center justify-between border-t border-[#E6DFD3] pt-4"><span className="font-semibold">Total</span><span className="text-xl font-bold text-[#1B263B]">{formatRupiah(detail.total_harga)}</span></div>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => { setDetail(null); onPrintReceipt(detail) }} className="min-h-[44px] rounded-xl border border-[#D9D2C5] px-4 text-sm font-semibold">Cetak Struk</button>{detail.status === 'selesai' && <button type="button" onClick={() => { setDetail(null); openRequest(detail) }} className="min-h-[44px] rounded-xl bg-[#B3261E] px-4 text-sm font-semibold text-white">Ajukan Void / Retur</button>}</div>
            </div>
          </div>
        </div>
      )}

      {target && (
        <form onSubmit={submitRequest} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between"><div><div className="flex items-center gap-2 text-[#B3261E]"><AlertTriangle className="h-5 w-5" /><h3 className="font-bold">Ajukan Void / Retur</h3></div><p className="mt-1 text-sm text-[#64748B]">{target.nomor_transaksi}</p></div><button type="button" onClick={() => setTarget(null)}><X className="h-5 w-5" /></button></div>
            <div className="mt-4 space-y-3">
              <label className="block text-sm font-semibold text-[#1B263B]">Jenis Pengajuan<select value={jenis} onChange={(e) => setJenis(e.target.value)} className="mt-1 min-h-[46px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3"><option value="void">Void — salah input / pembatalan</option><option value="retur">Retur — barang dikembalikan pelanggan</option></select></label>
              <label className="block text-sm font-semibold text-[#1B263B]">Alasan Wajib<textarea required value={alasan} onChange={(e) => setAlasan(e.target.value)} rows="3" placeholder="Tuliskan alasan pengajuan..." className="mt-1 w-full rounded-xl border border-[#D9D2C5] px-3 py-2.5 outline-none focus:border-[#7A2D70]" /></label>
              {errorMsg && <p className="text-sm font-medium text-[#B3261E]">{errorMsg}</p>}
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setTarget(null)} className="min-h-[44px] rounded-xl border border-[#D9D2C5] px-4 text-sm font-semibold">Batal</button><button disabled={submitting} className="min-h-[44px] rounded-xl bg-[#1B263B] px-4 text-sm font-semibold text-white disabled:opacity-50">{submitting ? 'Mengirim...' : 'Kirim Pengajuan'}</button></div>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
