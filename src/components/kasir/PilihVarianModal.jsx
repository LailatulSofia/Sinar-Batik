import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Delete,
  Package,
  Plus,
  RotateCcw,
  Ruler,
  X,
} from 'lucide-react'
import {
  formatMeter,
  formatRupiah,
  hitungHargaItem,
  YARD_TO_METER,
} from '../../lib/format'

const QUICK_METERS = [0.5, 1, 2, 5]
const QUICK_CMS = [50, 100, 200, 500]
const QUICK_YARDS = [1, 5, 10, 20]
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0']

export default function PilihVarianModal({
  kain,
  cartItems,
  onClose,
  onAddToCart,
}) {
  const warnaLots = kain.warna_lot || []
  const firstAvailable =
    warnaLots.find((w) => Number(w.sisa_meter) > 0) || warnaLots[0] || null

  const [selectedLotId, setSelectedLotId] = useState(firstAvailable?.id || '')
  const [modeBeli, setModeBeli] = useState('meter') // 'meter' | 'yard' | 'roll'
  const [unitMode, setUnitMode] = useState('m') // 'm' | 'cm' (khusus modeBeli === 'meter')
  const [inputValue, setInputValue] = useState('1')
  const [rollCount, setRollCount] = useState(1)

  const selectedLot = useMemo(
    () => warnaLots.find((w) => w.id === selectedLotId) || null,
    [warnaLots, selectedLotId]
  )

  const alreadyInCartForLot = useMemo(() => {
    return cartItems
      .filter(
        (item) =>
          item.kainId === kain.id && item.warnaLotId === (selectedLot?.id || null)
      )
      .reduce((acc, item) => acc + Number(item.jumlahMeter), 0)
  }, [cartItems, kain.id, selectedLot])

  const hasDifferentLotInCart = useMemo(() => {
    if (!selectedLot) return false
    return cartItems.some(
      (item) =>
        item.kainId === kain.id &&
        item.kodeLot &&
        item.kodeLot !== selectedLot.kode_lot
    )
  }, [cartItems, kain.id, selectedLot])

  const hasMultipleLotsForKain = useMemo(() => {
    const distinctLots = new Set(warnaLots.map((w) => w.kode_lot))
    return distinctLots.size > 1
  }, [warnaLots])

  const parsedMeter = useMemo(() => {
    if (modeBeli === 'roll') {
      return Number(rollCount) * Number(kain.isi_roll_meter || 0)
    }
    const raw = parseFloat(inputValue.replace(',', '.'))
    if (Number.isNaN(raw) || raw <= 0) return 0
    if (modeBeli === 'yard') {
      return Number((raw * YARD_TO_METER).toFixed(2))
    }
    return unitMode === 'cm' ? Number((raw / 100).toFixed(2)) : Number(raw.toFixed(2))
  }, [modeBeli, rollCount, kain.isi_roll_meter, inputValue, unitMode])

  const availableLotMeter = selectedLot
    ? Number(selectedLot.sisa_meter) - alreadyInCartForLot
    : Number(kain.sisa_meter)

  const exceedsStock = parsedMeter > availableLotMeter
  const pricing = useMemo(
    () =>
      hitungHargaItem({
        kain,
        jumlahMeter: parsedMeter,
        jumlahRoll: rollCount,
        modeBeli,
      }),
    [kain, parsedMeter, rollCount, modeBeli]
  )

  const handleKeypad = (key) => {
    if (key === '.' && inputValue.includes('.')) return
    if (inputValue === '0' && key !== '.') {
      setInputValue(key)
      return
    }
    setInputValue((prev) => (prev.length < 7 ? prev + key : prev))
  }

  const handleQuickAdd = (amount) => {
    const current = parseFloat(inputValue) || 0
    const next = Number((current + amount).toFixed(2))
    setInputValue(String(next))
  }

  const handleConfirm = () => {
    if (parsedMeter <= 0 || exceedsStock) return
    onAddToCart({
      kainId: kain.id,
      kodeKain: kain.kode,
      namaKain: kain.nama,
      rak: kain.rak,
      kain,
      warnaLotId: selectedLot?.id || null,
      namaWarna: selectedLot?.nama_warna || 'Standar',
      hexWarna: selectedLot?.hex_warna || '#1B263B',
      kodeLot: selectedLot?.kode_lot || '-',
      maxLotMeter: selectedLot
        ? Number(selectedLot.sisa_meter)
        : Number(kain.sisa_meter),
      jenisSatuan: pricing.jenisSatuan,
      jumlahMeter: pricing.jumlahMeter,
      jumlahRoll: pricing.jumlahRoll,
      hargaSatuan: pricing.hargaSatuan,
      subtotal: pricing.subtotal,
      isGrosir: pricing.isGrosir,
    })
  }

  const quickButtons =
    modeBeli === 'yard'
      ? QUICK_YARDS
      : unitMode === 'm'
        ? QUICK_METERS
        : QUICK_CMS
  const unitLabel =
    modeBeli === 'yard' ? 'yd' : unitMode === 'cm' ? 'cm' : 'm'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pilih-varian-title"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-2xl sm:p-6">
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DFD3] pb-4">
          <div>
            <p className="text-sm font-medium text-[#B85D3B]">
              {kain.kode} • Rak {kain.rak} • Lebar {kain.lebar_cm} cm
            </p>
            <h2
              id="pilih-varian-title"
              className="text-xl font-bold text-[#1B263B]"
            >
              {kain.nama}
            </h2>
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

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {/* Kiri: Pilih Warna & Lot + Mode Beli */}
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-[#1B263B]">
                1. Pilih Warna &amp; Lot
              </h3>
              <p className="mt-0.5 text-xs text-[#4E5968]">
                Catatan: warna pada layar dapat sedikit berbeda dari kain asli.
              </p>
              <div className="mt-2.5 space-y-2.5">
                {warnaLots.map((wl) => {
                  const sisa = Number(wl.sisa_meter)
                  const selected = wl.id === selectedLotId
                  const habis = sisa <= 0
                  return (
                    <button
                      key={wl.id}
                      type="button"
                      disabled={habis}
                      onClick={() => setSelectedLotId(wl.id)}
                      className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        habis
                          ? 'cursor-not-allowed border-[#E5A9A3] bg-[#FDE4E1]/40 opacity-60'
                          : selected
                            ? 'border-[#1B263B] bg-[#FAF7F2] ring-2 ring-[#1B263B]/20'
                            : 'border-[#E6DFD3] bg-white hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="h-7 w-7 shrink-0 rounded-full border border-[#D9D2C5] shadow-xs"
                          style={{ backgroundColor: wl.hex_warna }}
                        />
                        <div>
                          <p className="text-base font-semibold text-[#1B263B]">
                            {wl.nama_warna}
                          </p>
                          <p className="text-sm text-[#4E5968]">
                            Lot {wl.kode_lot}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#1B263B]">
                        Sisa {formatMeter(sisa)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {(hasDifferentLotInCart || hasMultipleLotsForKain) && (
              <div className="flex items-start gap-2.5 rounded-xl bg-[#FFEFD0] p-3.5 text-sm text-[#7A4300]">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <p>
                  {hasDifferentLotInCart
                    ? 'Perhatian: Di keranjang sudah ada kain ini dengan kode lot berbeda. Warna antar lot bisa sedikit berbeda.'
                    : 'Kain ini memiliki lebih dari satu kode lot. Pastikan jumlah sesuai lot yang dipilih agar warna seragam.'}
                </p>
              </div>
            )}

            {/* Pilihan Mode Beli: Meter / Yard / Roll */}
            <div>
              <h3 className="text-base font-semibold text-[#1B263B]">
                2. Pilih Satuan Pembelian
              </h3>
              <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setModeBeli('meter')
                    setUnitMode('m')
                    setInputValue('1')
                  }}
                  className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold ${
                    modeBeli === 'meter'
                      ? 'border-[#1B263B] bg-[#1B263B] text-white'
                      : 'border-[#D9D2C5] bg-white text-[#1B263B] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Ruler className="h-4 w-4" aria-hidden="true" />
                  <span>Meter</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModeBeli('yard')
                    setInputValue('1')
                  }}
                  className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold ${
                    modeBeli === 'yard'
                      ? 'border-[#1B263B] bg-[#1B263B] text-white'
                      : 'border-[#D9D2C5] bg-white text-[#1B263B] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Ruler className="h-4 w-4" aria-hidden="true" />
                  <span>Yard</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModeBeli('roll')}
                  className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold ${
                    modeBeli === 'roll'
                      ? 'border-[#1B263B] bg-[#1B263B] text-white'
                      : 'border-[#D9D2C5] bg-white text-[#1B263B] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Package className="h-4 w-4" aria-hidden="true" />
                  <span>Roll ({kain.isi_roll_meter}m)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Kanan: Input Panjang / Roll */}
          <div className="space-y-4">
            {modeBeli !== 'roll' ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1B263B]">
                    3. Masukkan Panjang ({modeBeli === 'yard' ? 'Yard' : 'Meter/Cm'})
                  </h3>
                  {modeBeli === 'meter' && (
                    <div className="inline-flex rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUnitMode('m')
                          setInputValue('1')
                        }}
                        className={`min-h-[40px] rounded-lg px-3 text-sm font-semibold ${
                          unitMode === 'm'
                            ? 'bg-[#1B263B] text-white'
                            : 'text-[#1B263B]'
                        }`}
                      >
                        Meter
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUnitMode('cm')
                          setInputValue('100')
                        }}
                        className={`min-h-[40px] rounded-lg px-3 text-sm font-semibold ${
                          unitMode === 'cm'
                            ? 'bg-[#1B263B] text-white'
                            : 'text-[#1B263B]'
                        }`}
                      >
                        Cm
                      </button>
                    </div>
                  )}
                </div>

                {/* Tampilan Angka */}
                <div className="flex items-baseline justify-between rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-4 py-3">
                  <span className="text-2xl font-bold text-[#1B263B]">
                    {inputValue || '0'} {unitLabel}
                  </span>
                  <span className="text-sm font-medium text-[#4E5968]">
                    = {formatMeter(parsedMeter)}
                  </span>
                </div>

                {modeBeli === 'yard' && (
                  <p className="text-xs text-[#4E5968]">
                    Konversi standar: 1 yard = 0,9144 meter (stok dipotong dalam meter).
                  </p>
                )}

                {/* Tombol Cepat */}
                <div className="grid grid-cols-4 gap-2">
                  {quickButtons.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleQuickAdd(val)}
                      className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-white text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                    >
                      +{val} {unitLabel}
                    </button>
                  ))}
                </div>

                {/* Papan Angka Besar */}
                <div className="grid grid-cols-3 gap-2.5">
                  {KEYPAD_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleKeypad(key)}
                      className="min-h-[52px] rounded-xl border border-[#D9D2C5] bg-white text-xl font-bold text-[#1B263B] hover:bg-[#FAF7F2] active:scale-[0.98]"
                    >
                      {key}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setInputValue((prev) =>
                        prev.length > 1 ? prev.slice(0, -1) : ''
                      )
                    }
                    className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border border-[#D9D2C5] bg-white text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                  >
                    <Delete className="h-5 w-5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setInputValue('')}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#D9D2C5] bg-white text-sm font-medium text-[#4E5968] hover:bg-[#FAF7F2]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Kosongkan Angka</span>
                </button>
              </>
            ) : (
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-[#1B263B]">
                  3. Jumlah Roll ({kain.isi_roll_meter} m/roll)
                </h3>

                <div className="grid grid-cols-3 gap-3">
                  {[1, 2, 3].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRollCount(r)}
                      className={`min-h-[56px] rounded-xl border text-base font-bold ${
                        rollCount === r
                          ? 'border-[#1B263B] bg-[#FAF7F2] text-[#1B263B]'
                          : 'border-[#D9D2C5] bg-white text-[#1B263B]'
                      }`}
                    >
                      {r} Roll
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
                  <button
                    type="button"
                    onClick={() => setRollCount((r) => Math.max(1, r - 1))}
                    className="min-h-[48px] min-w-[48px] rounded-xl border border-[#D9D2C5] bg-white text-xl font-bold"
                  >
                    -
                  </button>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-[#1B263B]">
                      {rollCount} Roll
                    </p>
                    <p className="text-sm text-[#4E5968]">
                      Total {formatMeter(parsedMeter)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRollCount((r) => r + 1)}
                    className="min-h-[48px] min-w-[48px] rounded-xl border border-[#D9D2C5] bg-white text-xl font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Info Harga & Grosir Otomatis */}
            <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4 space-y-2">
              <div className="flex items-center justify-between text-sm text-[#4E5968]">
                <span>Sisa Meter tersedia di lot ini</span>
                <span className="font-semibold text-[#1B263B]">
                  {formatMeter(availableLotMeter)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm text-[#4E5968]">
                <span>Harga satuan</span>
                <span className="font-semibold text-[#1B263B]">
                  {formatRupiah(pricing.hargaSatuan)} /{' '}
                  {modeBeli === 'roll' ? 'roll' : 'm'}
                </span>
              </div>
              {modeBeli !== 'roll' && pricing.isGrosir && (
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#DCF5E5] px-2.5 py-1 text-sm font-semibold text-[#0B6B35]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Harga Grosir Otomatis (≥ {kain.grosir_min_meter} m)
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-[#E6DFD3] pt-2">
                <span className="text-base font-semibold text-[#1B263B]">
                  Subtotal
                </span>
                <span className="text-xl font-bold text-[#B85D3B]">
                  {formatRupiah(pricing.subtotal)}
                </span>
              </div>
            </div>

            {exceedsStock && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-[#FDE4E1] p-3.5 text-sm text-[#B3261E]"
              >
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <p className="font-medium">
                  Jumlah melebihi Sisa Meter pada lot ini (tersedia{' '}
                  {formatMeter(availableLotMeter)}). Kurangi jumlah atau pilih
                  warna/lot lain.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={parsedMeter <= 0 || exceedsStock || !selectedLot}
              onClick={handleConfirm}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white hover:bg-[#263552] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              <span>Tambah ke Keranjang</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
