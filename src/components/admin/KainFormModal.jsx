import { useState } from 'react'
import { AlertCircle, Plus, Save, X } from 'lucide-react'
import { simpanDataKain, tambahWarnaLot } from '../../lib/adminService'

const BAHAN_OPTIONS = [
  'Katun',
  'Rayon',
  'Linen',
  'Satin',
  'Denim',
  'Drill',
  'Batik',
  'Seragam',
  'Lainnya',
]

export default function KainFormModal({ kain, onClose, onSaved }) {
  const isEdit = Boolean(kain)
  const existingModal = Array.isArray(kain?.kain_modal)
    ? kain.kain_modal[0]?.modal_per_meter
    : kain?.kain_modal?.modal_per_meter

  const [form, setForm] = useState({
    kode: kain?.kode || '',
    nama: kain?.nama || '',
    bahan: kain?.bahan || 'Katun',
    lebar_cm: kain?.lebar_cm || 150,
    gramasi: kain?.gramasi || '',
    harga_eceran: kain?.harga_eceran || '',
    harga_grosir: kain?.harga_grosir || '',
    grosir_min_meter: kain?.grosir_min_meter || 20,
    harga_roll: kain?.harga_roll || '',
    isi_roll_meter: kain?.isi_roll_meter || 50,
    minimum_meter: kain?.minimum_meter || 20,
    rak: kain?.rak || '',
    foto_url: kain?.foto_url || '',
    modal_per_meter: existingModal ?? '',
    warna_nama: '',
    warna_hex: '#1B263B',
    kode_lot: 'L01',
    stok_awal: 0,
  })

  // Tambah varian warna/lot baru pada mode edit
  const [newLot, setNewLot] = useState({
    namaWarna: '',
    hexWarna: '#B85D3B',
    kodeLot: '',
  })

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setErrorMsg('')
    setSubmitting(true)
    try {
      await simpanDataKain({
        id: kain?.id || null,
        ...form,
      })
      onSaved()
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan data kain.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddLot = async () => {
    if (!newLot.namaWarna.trim() || !newLot.kodeLot.trim()) {
      setErrorMsg('Nama warna dan kode lot baru wajib diisi.')
      return
    }
    setErrorMsg('')
    try {
      await tambahWarnaLot({
        kainId: kain.id,
        ...newLot,
      })
      setNewLot({ namaWarna: '', hexWarna: '#B85D3B', kodeLot: '' })
      onSaved()
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menambah warna/lot.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kain-form-title"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-4">
          <div>
            <h2 id="kain-form-title" className="text-xl font-bold text-[#1B263B]">
              {isEdit ? `Ubah Data Kain — ${kain.kode}` : 'Tambah Kain Baru'}
            </h2>
            <p className="text-sm text-[#4E5968]">
              Lengkapi detail kain, harga jual, harga modal, dan lokasi rak.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#D9D2C5] px-4 text-base font-medium text-[#1B263B] hover:bg-[#FAF7F2]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
            <span>Tutup</span>
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[#E5A9A3] bg-[#FDE4E1] p-3.5 text-sm font-medium text-[#B3261E]"
          >
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Kode Kain
              </label>
              <input
                type="text"
                required
                value={form.kode}
                onChange={(e) => setForm({ ...form, kode: e.target.value })}
                placeholder="KTN-004"
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-[#1B263B]">
                Nama Kain
              </label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Katun Toyobo Polos"
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Bahan
              </label>
              <select
                value={form.bahan}
                onChange={(e) => setForm({ ...form, bahan: e.target.value })}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3 text-base"
              >
                {BAHAN_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Lebar (cm)
              </label>
              <input
                type="number"
                required
                min="1"
                value={form.lebar_cm}
                onChange={(e) => setForm({ ...form, lebar_cm: e.target.value })}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Gramasi (opsional)
              </label>
              <input
                type="text"
                value={form.gramasi}
                onChange={(e) => setForm({ ...form, gramasi: e.target.value })}
                placeholder="140 gsm"
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Lokasi Rak
              </label>
              <input
                type="text"
                required
                value={form.rak}
                onChange={(e) => setForm({ ...form, rak: e.target.value })}
                placeholder="A1"
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Harga Beli / Modal (Rp/m)
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.modal_per_meter}
                onChange={(e) =>
                  setForm({ ...form, modal_per_meter: e.target.value })
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Harga Eceran (Rp/m)
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.harga_eceran}
                onChange={(e) =>
                  setForm({ ...form, harga_eceran: e.target.value })
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Harga Grosir (Rp/m)
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.harga_grosir}
                onChange={(e) =>
                  setForm({ ...form, harga_grosir: e.target.value })
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Min. Grosir (m)
              </label>
              <input
                type="number"
                required
                min="1"
                value={form.grosir_min_meter}
                onChange={(e) =>
                  setForm({ ...form, grosir_min_meter: e.target.value })
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Harga Roll (Rp)
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.harga_roll}
                onChange={(e) =>
                  setForm({ ...form, harga_roll: e.target.value })
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Isi per Roll (m)
              </label>
              <input
                type="number"
                required
                min="1"
                value={form.isi_roll_meter}
                onChange={(e) =>
                  setForm({ ...form, isi_roll_meter: e.target.value })
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1B263B]">
                Batas Minimum (m)
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.minimum_meter}
                onChange={(e) =>
                  setForm({ ...form, minimum_meter: e.target.value })
                }
                className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1B263B]">
              URL Foto Kain (opsional)
            </label>
            <input
              type="url"
              value={form.foto_url}
              onChange={(e) => setForm({ ...form, foto_url: e.target.value })}
              placeholder="https://..."
              className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
            />
          </div>

          {!isEdit && (
            <div className="grid gap-4 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4 sm:grid-cols-4">
              <div>
                <label className="block text-sm font-semibold text-[#1B263B]">
                  Warna Awal
                </label>
                <input
                  type="text"
                  required
                  value={form.warna_nama}
                  onChange={(e) =>
                    setForm({ ...form, warna_nama: e.target.value })
                  }
                  placeholder="Maroon"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#1B263B]">
                  Kode Warna
                </label>
                <input
                  type="color"
                  value={form.warna_hex}
                  onChange={(e) =>
                    setForm({ ...form, warna_hex: e.target.value })
                  }
                  className="mt-1 h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white p-1"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#1B263B]">
                  Nomor Lot
                </label>
                <input
                  type="text"
                  required
                  value={form.kode_lot}
                  onChange={(e) =>
                    setForm({ ...form, kode_lot: e.target.value })
                  }
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#1B263B]">
                  Stok Awal (m)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.stok_awal}
                  onChange={(e) =>
                    setForm({ ...form, stok_awal: e.target.value })
                  }
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3 text-base"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white hover:bg-[#263552] disabled:opacity-50"
          >
            <Save className="h-5 w-5" aria-hidden="true" />
            <span>{submitting ? 'Menyimpan...' : 'Simpan Data Kain'}</span>
          </button>
        </form>

        {isEdit && (
          <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4 space-y-3">
            <h3 className="text-base font-bold text-[#1B263B]">
              Tambah Warna / Lot Baru untuk {kain.nama}
            </h3>
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                value={newLot.namaWarna}
                onChange={(e) =>
                  setNewLot({ ...newLot, namaWarna: e.target.value })
                }
                placeholder="Nama warna"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-white px-3 text-base"
              />
              <input
                type="color"
                value={newLot.hexWarna}
                onChange={(e) =>
                  setNewLot({ ...newLot, hexWarna: e.target.value })
                }
                className="h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white p-1"
              />
              <input
                type="text"
                value={newLot.kodeLot}
                onChange={(e) =>
                  setNewLot({ ...newLot, kodeLot: e.target.value })
                }
                placeholder="Kode Lot (misal B12)"
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-white px-3 text-base"
              />
              <button
                type="button"
                onClick={handleAddLot}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#B85D3B] px-4 text-sm font-semibold text-white hover:bg-[#9E4E30]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah Lot</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
