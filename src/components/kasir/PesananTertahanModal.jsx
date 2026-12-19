import { PlayCircle, Trash2, X } from 'lucide-react'
import { formatMeter, formatRupiah } from '../../lib/format'

export default function PesananTertahanModal({
  heldOrders,
  onClose,
  onResume,
  onDelete,
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tertahan-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#E4DDE4] bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E4DDE4] pb-4">
          <div>
            <h2 id="tertahan-title" className="text-xl font-bold text-[#1F1A1F]">
              Pesanan Tertahan ({heldOrders.length})
            </h2>
            <p className="text-sm text-[#5A4B5A]">
              Pilih pesanan untuk dilanjutkan ke keranjang aktif.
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

        <div className="max-h-[60vh] space-y-3 overflow-y-auto">
          {heldOrders.map((order) => {
            const total = order.items.reduce(
              (acc, i) => acc + Number(i.subtotal),
              0
            )
            return (
              <div
                key={order.id}
                className="rounded-xl border border-[#E4DDE4] bg-[#F6F3F6] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-[#1F1A1F]">
                      {order.namaPelanggan || 'Pelanggan Tanpa Nama'}
                    </p>
                    <p className="text-sm text-[#5A4B5A]">
                      Disimpan pukul{' '}
                      {new Date(order.savedAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      • {order.items.length} item
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-[#4A3B4A]">
                      {order.items.map((it, idx) => (
                        <span
                          key={idx}
                          className="rounded bg-white px-2 py-1"
                        >
                          {it.namaKain} ({formatMeter(it.jumlahMeter)})
                        </span>
                      ))}
                    </div>
                  </div>

                  <span className="text-base font-bold text-[#7B2D6B]">
                    {formatRupiah(total)}
                  </span>
                </div>

                <div className="mt-3 flex justify-end gap-2 border-t border-[#E4DDE4] pt-3">
                  <button
                    type="button"
                    onClick={() => onDelete(order.id)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#F3B8B2] bg-[#FDE4E1] px-3.5 text-sm font-semibold text-[#B3261E]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onResume(order)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#1B263B] px-4 text-sm font-semibold text-white hover:bg-[#263552]"
                  >
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Lanjutkan Pesanan</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
