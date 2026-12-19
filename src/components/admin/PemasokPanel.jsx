import { useEffect, useState } from 'react'
import {
  AlertCircle,
  MessageCircle,
  Plus,
  Save,
  Truck,
  X,
} from 'lucide-react'
import {
  fetchPemasokList,
  fetchRiwayatPemasok,
  simpanPemasok,
} from '../../lib/adminService'
import { formatMeter } from '../../lib/format'

export default function PemasokPanel() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [editing, setEditing] = useState(null)
  const [detailTarget, setDetailTarget] = useState(null)
  const [riwayat, setRiwayat] = useState([])

  const load = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      setList(await fetchPemasokList())
    } catch (err) {
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const openDetail = async (p) => {
    setDetailTarget(p)
    try {
      setRiwayat(await fetchRiwayatPemasok(p.id))
    } catch {
      setRiwayat([])
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    try {
      await simpanPemasok(editing)
      setEditing(null)
      await load()
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DFD3] bg-white p-5">
        <div>
          <h2 className="text-lg font-bold text-[#1B263B]">
            Data Pemasok Kain ({list.length})
          </h2>
          <p className="text-sm text-[#4E5968]">
            Kelola daftar pemasok, syarat bayar, dan hubungi langsung via WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              nama: '',
              kota: '',
              jenis_kain: '',
              kontak_wa: '',
              alamat: '',
              estimasi_kirim: '2-3 hari',
              syarat_bayar: 'tunai',
              minimum_order: 'min 3 roll',
              catatan_kualitas: '',
            })
          }
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B263B] px-5 text-sm font-semibold text-white hover:bg-[#263552]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Pemasok</span>
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-[#FDE4E1] p-4 text-sm font-medium text-[#B3261E]">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-[#E6DFD3] bg-white" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Truck className="h-5 w-5 text-[#B85D3B]" aria-hidden="true" />
                    <h3 className="text-base font-bold text-[#1B263B]">
                      {p.nama}
                    </h3>
                  </div>
                  <span className="rounded-lg bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold text-[#1B263B]">
                    {p.kota}
                  </span>
                </div>
                {p.jenis_kain && (
                  <p className="text-sm font-medium text-[#1B263B]">
                    Jenis kain: {p.jenis_kain}
                  </p>
                )}
                <p className="text-sm text-[#4E5968]">
                  Kirim: {p.estimasi_kirim} • Bayar: {p.syarat_bayar} •{' '}
                  {p.minimum_order}
                </p>
                {p.catatan_kualitas && (
                  <p className="text-sm text-[#4E5968]">
                    Catatan: {p.catatan_kualitas}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[#E6DFD3] pt-3">
                {p.kontak_wa && (
                  <a
                    href={`https://wa.me/${p.kontak_wa.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Halo ${p.nama}, kami dari toko kain Sinar Batik ingin menanyakan stok kain.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#0B6B35] px-4 text-sm font-semibold text-white hover:bg-[#09572B]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Hubungi lewat WhatsApp</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => openDetail(p)}
                  className="inline-flex min-h-[48px] items-center rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                >
                  Riwayat Pembelian
                </button>

                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="inline-flex min-h-[48px] items-center rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                >
                  Ubah
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah / Ubah Pemasok */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
              <h3 className="text-lg font-bold text-[#1B263B]">
                {editing.id ? 'Ubah Pemasok' : 'Tambah Pemasok Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[48px] rounded-xl px-3 text-sm font-medium text-[#4E5968]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={editing.nama}
                onChange={(e) => setEditing({ ...editing, nama: e.target.value })}
                placeholder="Nama Pemasok"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                required
                value={editing.kota}
                onChange={(e) => setEditing({ ...editing, kota: e.target.value })}
                placeholder="Kota"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                value={editing.jenis_kain || ''}
                onChange={(e) =>
                  setEditing({ ...editing, jenis_kain: e.target.value })
                }
                placeholder="Jenis kain yang dipasok"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                value={editing.kontak_wa || ''}
                onChange={(e) =>
                  setEditing({ ...editing, kontak_wa: e.target.value })
                }
                placeholder="Nomor WhatsApp (628...)"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                required
                value={editing.estimasi_kirim}
                onChange={(e) =>
                  setEditing({ ...editing, estimasi_kirim: e.target.value })
                }
                placeholder="Estimasi kirim"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                required
                value={editing.syarat_bayar}
                onChange={(e) =>
                  setEditing({ ...editing, syarat_bayar: e.target.value })
                }
                placeholder="Syarat bayar"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                required
                value={editing.minimum_order}
                onChange={(e) =>
                  setEditing({ ...editing, minimum_order: e.target.value })
                }
                placeholder="Minimal order"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                value={editing.catatan_kualitas || ''}
                onChange={(e) =>
                  setEditing({ ...editing, catatan_kualitas: e.target.value })
                }
                placeholder="Catatan kualitas"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <button
              type="submit"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-5 text-base font-semibold text-white hover:bg-[#263552]"
            >
              <Save className="h-5 w-5" aria-hidden="true" />
              <span>Simpan Pemasok</span>
            </button>
          </form>
        </div>
      )}

      {/* Modal Detail Riwayat Pembelian Pemasok */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
              <h3 className="text-lg font-bold text-[#1B263B]">
                Riwayat Kain Masuk — {detailTarget.nama}
              </h3>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="min-h-[48px] rounded-xl px-3 text-sm font-medium text-[#4E5968]"
              >
                Tutup
              </button>
            </div>
            {riwayat.length === 0 ? (
              <p className="text-sm text-[#4E5968]">
                Belum ada catatan Kain Masuk dari pemasok ini.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {riwayat.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl bg-[#FAF7F2] p-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-[#1B263B]">
                        {r.kain?.nama} ({r.kain?.kode})
                      </p>
                      <p className="text-[#4E5968]">
                        {new Date(r.created_at).toLocaleDateString('id-ID')} •{' '}
                        {r.keterangan}
                      </p>
                    </div>
                    <span className="font-bold text-[#0B6B35]">
                      +{formatMeter(r.perubahan_meter)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
