import {
  CreditCard,
  PauseCircle,
  PlayCircle,
  ShoppingCart,
  Trash2,
  User,
} from 'lucide-react'
import { formatMeter, formatRupiah } from '../../lib/format'

export default function KeranjangPanel({
  items,
  pelangganList = [],
  namaPelanggan,
  onChangePelanggan,
  teleponPelanggan,
  onChangeTeleponPelanggan,
  catatan,
  onChangeCatatan,
  diskonNominal,
  onChangeDiskon,
  onUpdateItemMeter,
  onRemoveItem,
  onHoldOrder,
  heldOrdersCount,
  onOpenHeldOrders,
  onOpenPayment,
}) {
  const subtotalKotor = items.reduce((acc, i) => acc + Number(i.subtotal), 0)
  const diskonAman = Math.min(Math.max(0, Number(diskonNominal) || 0), subtotalKotor)
  const totalHarga = Math.max(0, subtotalKotor - diskonAman)

  return (
    <aside className="flex flex-col rounded-2xl border border-[#E4DDE4] bg-white p-4 shadow-xs lg:sticky lg:top-4 lg:max-h-[calc(100vh-110px)]">
      {/* Header Keranjang */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E4DDE4] pb-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-[#7B2D6B]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#1F1A1F]">
            Keranjang ({items.length})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {heldOrdersCount > 0 && (
            <button
              type="button"
              onClick={onOpenHeldOrders}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#FFEFD0] px-3 text-sm font-semibold text-[#7A4300] hover:bg-[#FCE3B3]"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>Tertahan ({heldOrdersCount})</span>
            </button>
          )}
          {items.length > 0 && (
            <button
              type="button"
              onClick={onHoldOrder}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E4DDE4] bg-white px-3 text-sm font-semibold text-[#1F1A1F] hover:bg-[#F6F3F6]"
            >
              <PauseCircle className="h-4 w-4" aria-hidden="true" />
              <span>Tahan</span>
            </button>
          )}
        </div>
      </div>

      {/* Daftar Item */}
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E4DDE4] bg-[#F6F3F6] p-6 text-center">
            <p className="text-base font-semibold text-[#1F1A1F]">
              Keranjang masih kosong
            </p>
            <p className="mt-1 text-sm text-[#5A4B5A]">
              Ketuk kartu kain di sebelah kiri untuk memilih warna, lot, dan
              jumlah meter.
            </p>
          </div>
        ) : (
          items.map((item, idx) => (
            <div
              key={`${item.kainId}-${item.warnaLotId}-${idx}`}
              className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-[#1F1A1F]">
                    {item.namaKain}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[#5A4B5A]">
                    <span
                      className="inline-block h-3.5 w-3.5 rounded-full border border-[#E4DDE4]"
                      style={{ backgroundColor: item.hexWarna }}
                    />
                    <span>
                      {item.namaWarna} (Lot {item.kodeLot})
                    </span>
                    {item.isGrosir && (
                      <span className="rounded bg-[#DCF5E5] px-1.5 py-0.5 text-xs font-semibold text-[#0B6B35]">
                        {item.jenisSatuan === 'roll' ? 'Roll' : 'Grosir'}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(idx)}
                  aria-label={`Hapus ${item.namaKain}`}
                  className="inline-flex min-h-[48px] items-center gap-1 rounded-xl px-2.5 text-sm font-medium text-[#B3261E] hover:bg-[#FDE4E1]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                {item.jenisSatuan === 'roll' ? (
                  <span className="text-sm font-semibold text-[#1F1A1F]">
                    {item.jumlahRoll} Roll ({formatMeter(item.jumlahMeter)})
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItemMeter(
                          idx,
                          Math.max(0.5, Number((item.jumlahMeter - 0.5).toFixed(2)))
                        )
                      }
                      className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E4DDE4] bg-white text-lg font-bold text-[#1F1A1F] hover:bg-[#FAF4F9]"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max={item.maxLotMeter}
                      value={item.jumlahMeter}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        if (!Number.isNaN(val) && val > 0) {
                          onUpdateItemMeter(idx, val)
                        }
                      }}
                      aria-label={`Jumlah meter ${item.namaKain}`}
                      className="min-h-[48px] w-20 rounded-xl border border-[#E4DDE4] bg-white px-2 text-center text-base font-semibold text-[#1F1A1F]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItemMeter(
                          idx,
                          Number((item.jumlahMeter + 0.5).toFixed(2))
                        )
                      }
                      className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E4DDE4] bg-white text-lg font-bold text-[#1F1A1F] hover:bg-[#FAF4F9]"
                    >
                      +
                    </button>
                  </div>
                )}

                <span className="text-base font-bold text-[#7B2D6B]">
                  {formatRupiah(item.subtotal)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pelanggan, Diskon, Catatan & Total */}
      <div className="mt-4 space-y-3 border-t border-[#E4DDE4] pt-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5A4B5A]">
              Nama pelanggan <span className="text-[#B3261E]">*</span>
            </label>
            <input
              type="text"
              list="daftar-pelanggan-kasir"
              value={namaPelanggan}
              onChange={(e) => onChangePelanggan(e.target.value)}
              placeholder="Pilih atau ketik nama pelanggan"
              required
              aria-label="Nama pelanggan wajib diisi"
              className="min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-3 text-sm text-[#1F1A1F] focus:border-[#1B263B] focus:bg-white focus:outline-none"
            />
            <datalist id="daftar-pelanggan-kasir">
              {pelangganList.map((p) => (
                <option key={p.id} value={p.nama} />
              ))}
            </datalist>
            <p className="mt-1 text-[11px] text-[#756875]">Pilih pelanggan yang sudah terdaftar agar nomor WhatsApp otomatis terisi.</p>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5A4B5A]">
              Nomor WhatsApp pelanggan <span className="text-[#B3261E]">*</span>
            </label>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={teleponPelanggan}
              onChange={(e) => onChangeTeleponPelanggan(e.target.value)}
              placeholder="08xxxxxxxxxx"
              required
              aria-label="Nomor WhatsApp pelanggan wajib diisi"
              className="min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-3 text-sm text-[#1F1A1F] focus:border-[#7B2D6B] focus:bg-white focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#756875]">Nomor tetap wajib diisi meskipun struk tidak dikirim lewat WhatsApp.</p>
          </div>
          <div className="sm:col-span-2">
            <input
              type="number"
              min="0"
              step="1000"
              value={diskonNominal || ''}
              onChange={(e) =>
                onChangeDiskon(Math.max(0, parseInt(e.target.value || '0', 10)))
              }
              placeholder="Diskon (Rp)"
              aria-label="Diskon dalam Rupiah"
              className="min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-3 text-sm text-[#1F1A1F] focus:border-[#7B2D6B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <input
          type="text"
          value={catatan}
          onChange={(e) => onChangeCatatan(e.target.value)}
          placeholder="Catatan pesanan (misal: potong 2 bagian)..."
          className="min-h-[48px] w-full rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] px-3 text-sm text-[#1F1A1F] focus:border-[#7B2D6B] focus:bg-white focus:outline-none"
        />

        <div className="space-y-1 rounded-xl bg-[#F6F3F6] p-3">
          <div className="flex justify-between text-sm text-[#5A4B5A]">
            <span>Subtotal</span>
            <span>{formatRupiah(subtotalKotor)}</span>
          </div>
          {diskonAman > 0 && (
            <div className="flex justify-between text-sm text-[#0B6B35]">
              <span>Diskon</span>
              <span>- {formatRupiah(diskonAman)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#E4DDE4] pt-1.5 text-lg font-bold text-[#1F1A1F]">
            <span>Total Bayar</span>
            <span className="text-[#7B2D6B]">{formatRupiah(totalHarga)}</span>
          </div>
        </div>

        {/* Satu tombol utama */}
        <button
          type="button"
          disabled={items.length === 0}
          onClick={onOpenPayment}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white hover:bg-[#263552] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CreditCard className="h-5 w-5" aria-hidden="true" />
          <span>Bayar {items.length > 0 ? formatRupiah(totalHarga) : ''}</span>
        </button>
      </div>
    </aside>
  )
}
