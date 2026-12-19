import { CheckCircle2, MessageCircle, Plus, Printer } from 'lucide-react'
import { formatMeter, formatRupiah } from '../../lib/format'

export default function StrukModal({ receipt, storeSettings, onNewOrder }) {
  if (!receipt) return null

  const items = receipt.items || receipt.transaksi_item || []
  const namaToko = storeSettings?.nama_toko || 'SINAR BATIK'
  const footerStruk =
    storeSettings?.footer_struk ||
    'Terima kasih telah berbelanja di Sinar Batik.'
  const waktu = new Date(receipt.created_at).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const whatsappNumber = String(receipt.telepon_pelanggan || '').replace(/\D/g, '').replace(/^0/, '62')

  const buildWhatsappText = () => {
    const lines = [
      `*${namaToko.toUpperCase()}*`,
      `No: ${receipt.nomor_transaksi}`,
      `Waktu: ${waktu}`,
      `Kasir: ${receipt.kasir_nama || '-'}`,
      receipt.nama_pelanggan ? `Pelanggan: ${receipt.nama_pelanggan}` : null,
      '---',
      ...items.map((item) => {
        const nama = item.namaKain || item.kain?.nama || 'Kain'
        const qty = item.jumlahMeter ?? item.jumlah_meter
        return `• ${nama} (${formatMeter(qty)}) = ${formatRupiah(item.subtotal)}`
      }),
      '---',
      `TOTAL: *${formatRupiah(receipt.total_harga)}*`,
      `Metode: ${String(receipt.metode_bayar).toUpperCase()}`,
      footerStruk,
    ].filter(Boolean)
    return encodeURIComponent(lines.join('\n'))
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="struk-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold ${
              receipt.offlinePending
                ? 'bg-[#FFEFD0] text-[#7A4300]'
                : 'bg-[#DCF5E5] text-[#0B6B35]'
            }`}
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>
              {receipt.offlinePending
                ? 'Tersimpan Offline (Menunggu Sinkron)'
                : 'Transaksi Berhasil Disimpan'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {whatsappNumber.length >= 10 && !receipt.offlinePending && <a
              href={`https://wa.me/${whatsappNumber}?text=${buildWhatsappText()}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B6B35] px-4 text-sm font-semibold text-white hover:bg-[#09572B]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Kirim Struk ke WhatsApp</span>
            </a>}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Cetak 58 mm</span>
            </button>
          </div>
        </div>

        {/* Pratinjau Struk 58 mm */}
        <div
          id="struk-title"
          className="mx-auto w-[230px] rounded-xl border border-dashed border-[#C5B9A5] bg-[#FAF7F2] p-4 font-mono text-xs text-[#1B263B] print:w-[58mm] print:border-0 print:bg-white print:p-0"
        >
          <div className="text-center">
            <p className="text-sm font-bold uppercase">{namaToko}</p>
            <p>Toko Kain &amp; Tekstil</p>
            <p className="mt-1 border-b border-dashed border-[#8A94A6] pb-2">
              {receipt.nomor_transaksi}
            </p>
          </div>

          <div className="mt-2 space-y-0.5 border-b border-dashed border-[#8A94A6] pb-2">
            <p>Waktu : {waktu}</p>
            <p>Kasir : {receipt.kasir_nama || '-'}</p>
            {receipt.nama_pelanggan && <p>Plg   : {receipt.nama_pelanggan}</p>}
            {receipt.telepon_pelanggan && <p>WA    : {receipt.telepon_pelanggan}</p>}
          </div>

          <div className="mt-2 space-y-2 border-b border-dashed border-[#8A94A6] pb-2">
            {items.map((item, i) => {
              const nama = item.namaKain || item.kain?.nama || 'Kain'
              const warna = item.namaWarna || item.warna_lot?.nama_warna || ''
              const lot = item.kodeLot || item.warna_lot?.kode_lot || ''
              const qty = item.jumlahMeter ?? item.jumlah_meter
              const roll = item.jumlahRoll ?? item.jumlah_roll
              const satuan = item.jenisSatuan || item.jenis_satuan
              return (
                <div key={i}>
                  <p className="font-bold">{nama}</p>
                  {warna && (
                    <p>
                      {warna} (Lot {lot})
                    </p>
                  )}
                  <div className="flex justify-between">
                    <span>
                      {satuan === 'roll'
                        ? `${roll} roll (${formatMeter(qty)})`
                        : formatMeter(qty)}
                    </span>
                    <span>{formatRupiah(item.subtotal)}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-2 space-y-0.5 border-b border-dashed border-[#8A94A6] pb-2">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>
                {formatRupiah(receipt.subtotal_kotor ?? receipt.total_harga)}
              </span>
            </div>
            {Number(receipt.diskon_nominal) > 0 && (
              <div className="flex justify-between">
                <span>Diskon</span>
                <span>-{formatRupiah(receipt.diskon_nominal)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold">
              <span>TOTAL</span>
              <span>{formatRupiah(receipt.total_harga)}</span>
            </div>
            <div className="flex justify-between">
              <span>Metode</span>
              <span className="uppercase">{receipt.metode_bayar}</span>
            </div>
            {receipt.metode_bayar === 'tunai' && (
              <>
                <div className="flex justify-between">
                  <span>Bayar</span>
                  <span>{formatRupiah(receipt.jumlah_bayar)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kembali</span>
                  <span>{formatRupiah(receipt.kembalian)}</span>
                </div>
              </>
            )}
          </div>

          {receipt.catatan && (
            <p className="mt-2 border-b border-dashed border-[#8A94A6] pb-2">
              Catatan: {receipt.catatan}
            </p>
          )}

          <p className="mt-2 text-center">{footerStruk}</p>
        </div>

        <button
          type="button"
          onClick={onNewOrder}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white hover:bg-[#263552] print:hidden"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>Transaksi Baru</span>
        </button>
      </div>
    </div>
  )
}
