import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Filter,
  Layers,
  MapPin,
  QrCode,
  Search,
  Sparkles,
} from 'lucide-react'
import { formatMeter, formatRupiah, getStokStatus } from '../../lib/format'

const BAHAN_LIST = [
  'Semua',
  'Katun',
  'Rayon',
  'Satin',
  'Drill',
  'Denim',
  'Linen',
  'Batik',
  'Seragam',
  'Lainnya',
]

function FabricCardVisual({ kain }) {
  if (kain.foto_url) {
    return (
      <img
        src={kain.foto_url}
        alt={kain.nama}
        className="h-32 w-full rounded-xl object-cover"
      />
    )
  }

  const swatches = kain.warna_lot || []
  const primaryHex = swatches[0]?.hex_warna || '#1B263B'
  const secondaryHex = swatches[1]?.hex_warna || primaryHex

  return (
    <div
      className="relative flex h-32 w-full flex-col justify-between overflow-hidden rounded-xl border border-[#E6DFD3] p-3"
      style={{
        background: `linear-gradient(135deg, ${primaryHex}33 0%, ${secondaryHex}44 100%)`,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1B263B]">
          {kain.kode}
        </span>
        {kain.terlaris && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#1B263B] px-2.5 py-1 text-xs font-medium text-white">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Terlaris</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {swatches.slice(0, 4).map((w) => (
          <span
            key={w.id}
            title={`${w.nama_warna} (Lot ${w.kode_lot})`}
            className="h-5 w-5 rounded-full border border-white shadow-xs"
            style={{ backgroundColor: w.hex_warna }}
          />
        ))}
        {swatches.length > 4 && (
          <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-[#1B263B]">
            +{swatches.length - 4}
          </span>
        )}
      </div>
    </div>
  )
}

export default function KatalogKain({ kainList, loading, onSelectKain }) {
  const [search, setSearch] = useState('')
  const [bahanFilter, setBahanFilter] = useState('Semua')
  const [warnaFilter, setWarnaFilter] = useState('Semua')
  const [scanNotice, setScanNotice] = useState('')

  const warnaOptions = useMemo(() => {
    const set = new Set()
    kainList.forEach((k) => {
      ;(k.warna_lot || []).forEach((w) => set.add(w.nama_warna))
    })
    return ['Semua', ...Array.from(set).sort()]
  }, [kainList])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return kainList.filter((k) => {
      if (bahanFilter !== 'Semua' && k.bahan !== bahanFilter) return false
      if (
        warnaFilter !== 'Semua' &&
        !(k.warna_lot || []).some((w) => w.nama_warna === warnaFilter)
      ) {
        return false
      }
      if (!q) return true
      return (
        k.nama.toLowerCase().includes(q) ||
        k.kode.toLowerCase().includes(q) ||
        k.rak.toLowerCase().includes(q) ||
        k.bahan.toLowerCase().includes(q)
      )
    })
  }, [kainList, search, bahanFilter, warnaFilter])

  const handleScanEnter = (e) => {
    if (e.key !== 'Enter') return
    const q = search.trim().toLowerCase()
    if (!q) return
    const exactMatch = kainList.find((k) => k.kode.toLowerCase() === q)
    if (exactMatch) {
      if (Number(exactMatch.sisa_meter) <= 0) {
        setScanNotice(`Kain ${exactMatch.kode} (${exactMatch.nama}) berstatus Habis.`)
        return
      }
      setScanNotice('')
      onSelectKain(exactMatch)
      return
    }
    if (filtered.length === 0) {
      setScanNotice(
        `Kode atau nama "${search.trim()}" tidak dikenal. Periksa kembali label gulungan kain.`
      )
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Pencarian, Scan Kode, & Filter */}
      <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[#4E5968]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                if (scanNotice) setScanNotice('')
              }}
              onKeyDown={handleScanEnter}
              placeholder="Cari nama kain, rak, atau scan kode lalu tekan Enter..."
              className="min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] pr-11 pl-11 text-base text-[#1B263B] placeholder:text-[#7A8494] focus:border-[#1B263B] focus:bg-white focus:outline-none"
            />
            <QrCode
              className="pointer-events-none absolute top-1/2 right-3.5 h-5 w-5 -translate-y-1/2 text-[#B85D3B]"
              aria-hidden="true"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 shrink-0 text-[#4E5968]" aria-hidden="true" />
            <select
              value={warnaFilter}
              onChange={(e) => setWarnaFilter(e.target.value)}
              aria-label="Filter warna kain"
              className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base text-[#1B263B] focus:border-[#1B263B] focus:bg-white focus:outline-none"
            >
              {warnaOptions.map((w) => (
                <option key={w} value={w}>
                  {w === 'Semua' ? 'Semua Warna' : w}
                </option>
              ))}
            </select>
          </div>
        </div>

        {scanNotice && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-[#FDE4E1] px-3.5 py-2.5 text-sm font-medium text-[#B3261E]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{scanNotice}</span>
          </div>
        )}

        {/* Filter Bahan */}
        <div className="flex flex-wrap gap-2">
          {BAHAN_LIST.map((bahan) => {
            const active = bahanFilter === bahan
            return (
              <button
                key={bahan}
                type="button"
                onClick={() => setBahanFilter(bahan)}
                className={`min-h-[48px] rounded-xl px-4 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#1B263B] text-white'
                    : 'border border-[#E6DFD3] bg-[#FAF7F2] text-[#1B263B] hover:bg-[#EFE9DE]'
                }`}
              >
                {bahan}
              </button>
            )
          })}
        </div>
      </div>

      {/* Grid Kartu Kain */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-[#E6DFD3] bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-8 text-center">
          <p className="text-base font-semibold text-[#1B263B]">
            Kain tidak ditemukan
          </p>
          <p className="mt-1 text-sm text-[#4E5968]">
            Coba ubah kata kunci pencarian atau pilih filter Bahan / Warna lain.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((kain) => {
            const status = getStokStatus(kain.sisa_meter, kain.minimum_meter)
            const isHabis = status.key === 'habis'

            return (
              <button
                key={kain.id}
                type="button"
                disabled={isHabis}
                onClick={() => onSelectKain(kain)}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-4 text-left transition ${
                  isHabis
                    ? 'cursor-not-allowed border-[#E5A9A3] opacity-75'
                    : 'border-[#E6DFD3] hover:border-[#1B263B] hover:shadow-md active:scale-[0.99]'
                }`}
              >
                <div className="space-y-3">
                  <FabricCardVisual kain={kain} />

                  <div>
                    <h3 className="text-base font-bold text-[#1B263B]">
                      {kain.nama}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-[#4E5968]">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {kain.bahan} • {kain.lebar_cm} cm
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        <span>Rak {kain.rak}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#E6DFD3] pt-3">
                  <div>
                    <p className="text-lg font-bold text-[#1B263B]">
                      {formatRupiah(kain.harga_eceran)}
                      <span className="text-sm font-normal text-[#4E5968]">
                        /m
                      </span>
                    </p>
                    <p className="text-sm text-[#4E5968]">
                      Grosir {formatRupiah(kain.harga_grosir)}/m (≥{' '}
                      {kain.grosir_min_meter} m)
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1B263B]">
                      Sisa Meter: {formatMeter(kain.sisa_meter)}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-semibold ${status.bg} ${status.text}`}
                    >
                      {status.key === 'habis' ? (
                        <Ban className="h-4 w-4" aria-hidden="true" />
                      ) : status.key === 'menipis' ? (
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{status.label}</span>
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
