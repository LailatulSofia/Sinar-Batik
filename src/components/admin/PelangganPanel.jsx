import { useEffect, useState } from 'react'
import { AlertCircle, Phone, Plus, Save, UserCheck, X } from 'lucide-react'
import { fetchPelangganList, simpanPelanggan } from '../../lib/adminService'

const TIPE_LABELS = {
  umum: 'Umum',
  penjahit: 'Penjahit',
  konveksi: 'Konveksi',
  butik: 'Butik',
}

export default function PelangganPanel() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [editing, setEditing] = useState(null)

  const load = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      setList(await fetchPelangganList())
    } catch (err) {
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    try {
      await simpanPelanggan(editing)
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
            Data Pelanggan ({list.length})
          </h2>
          <p className="text-sm text-[#4E5968]">
            Daftar pelanggan tetap, penjahit, konveksi, dan butik untuk
            mempercepat pemilihan di Kasir.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              nama: '',
              telepon: '',
              alamat: '',
              tipe: 'penjahit',
              catatan: '',
            })
          }
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B263B] px-5 text-sm font-semibold text-white hover:bg-[#263552]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Pelanggan</span>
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserCheck
                      className="h-5 w-5 shrink-0 text-[#B85D3B]"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-[#1B263B]">
                      {p.nama}
                    </h3>
                  </div>
                  <span className="rounded-lg bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold text-[#1B263B]">
                    {TIPE_LABELS[p.tipe] || p.tipe}
                  </span>
                </div>
                {p.telepon && (
                  <p className="inline-flex items-center gap-1.5 text-sm text-[#4E5968]">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{p.telepon}</span>
                  </p>
                )}
                {p.alamat && <p className="text-sm text-[#4E5968]">{p.alamat}</p>}
                {p.catatan && (
                  <p className="text-xs text-[#4E5968]">{p.catatan}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setEditing(p)}
                className="min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] text-sm font-semibold text-[#1B263B] hover:bg-[#EFE9DE]"
              >
                Ubah Data
              </button>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-3">
              <h3 className="text-lg font-bold text-[#1B263B]">
                {editing.id ? 'Ubah Pelanggan' : 'Tambah Pelanggan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[48px] rounded-xl px-3 text-sm font-medium text-[#4E5968]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={editing.nama}
                onChange={(e) => setEditing({ ...editing, nama: e.target.value })}
                placeholder="Nama pelanggan / usaha"
                className="min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={editing.telepon || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, telepon: e.target.value })
                  }
                  placeholder="No. HP / WhatsApp"
                  className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
                />
                <select
                  value={editing.tipe || 'umum'}
                  onChange={(e) =>
                    setEditing({ ...editing, tipe: e.target.value })
                  }
                  className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3 text-base"
                >
                  <option value="umum">Umum</option>
                  <option value="penjahit">Penjahit</option>
                  <option value="konveksi">Konveksi</option>
                  <option value="butik">Butik</option>
                </select>
              </div>
              <input
                type="text"
                value={editing.alamat || ''}
                onChange={(e) =>
                  setEditing({ ...editing, alamat: e.target.value })
                }
                placeholder="Alamat"
                className="min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
              <input
                type="text"
                value={editing.catatan || ''}
                onChange={(e) =>
                  setEditing({ ...editing, catatan: e.target.value })
                }
                placeholder="Catatan (opsional)"
                className="min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <button
              type="submit"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-5 text-base font-semibold text-white hover:bg-[#263552]"
            >
              <Save className="h-5 w-5" aria-hidden="true" />
              <span>Simpan Pelanggan</span>
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
