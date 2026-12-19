import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Download,
  Printer,
  TrendingUp,
} from 'lucide-react'
import { fetchLaporanData } from '../../lib/adminService'
import { formatMeter, formatRupiah } from '../../lib/format'


function PaginationControls({
  totalRows,
  rowsPerPage,
  currentPage,
  totalPages,
  onRowsPerPageChange,
  onPageChange,
}) {
  if (totalRows === 0) return null

  const start = (currentPage - 1) * rowsPerPage + 1
  const end = Math.min(currentPage * rowsPerPage, totalRows)
  const pages = []
  const startPage = Math.max(1, currentPage - 2)
  const endPage = Math.min(totalPages, startPage + 4)

  for (let page = startPage; page <= endPage; page += 1) pages.push(page)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEE8EE] px-4 py-3 text-xs text-[#64748B]">
      <div className="flex items-center gap-2">
        <span>Tampilkan</span>
        <select
          value={rowsPerPage}
          onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
          className="rounded-lg border border-[#D9D2C5] bg-white px-2.5 py-1.5 font-semibold text-[#1B263B] outline-none"
        >
          <option value={10}>10 baris</option>
          <option value={25}>25 baris</option>
          <option value={50}>50 baris</option>
          <option value={100}>100 baris</option>
        </select>
        <span>
          {start}-{end} dari {totalRows} data
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="rounded-lg border border-[#D9D2C5] bg-white px-3 py-1.5 font-semibold text-[#1B263B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Sebelumnya
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`min-w-9 rounded-lg border px-3 py-1.5 font-semibold ${
              page === currentPage
                ? 'border-[#1B263B] bg-[#1B263B] text-white'
                : 'border-[#D9D2C5] bg-white text-[#1B263B]'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="rounded-lg border border-[#D9D2C5] bg-white px-3 py-1.5 font-semibold text-[#1B263B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
    </div>
  )
}

function MonthlyAreaChart({ points }) {
  if (!points || points.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl bg-[#FAF7F2] text-sm text-[#4E5968]">
        Belum ada data penjualan pada bulan ini.
      </div>
    )
  }

  const maxVal = Math.max(100000, ...points.map((p) => p.total))
  const width = 680
  const height = 180
  const padX = 28
  const padY = 20
  const innerW = width - padX * 2
  const innerH = height - padY * 2

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * innerW
    const y = padY + innerH - (p.total / maxVal) * innerH
    return { x, y, ...p }
  })

  const linePts = coords.map((c) => `${c.x},${c.y}`).join(' ')
  const areaPts =
    coords.length > 1
      ? `${coords[0].x},${padY + innerH} ${linePts} ${coords[coords.length - 1].x},${padY + innerH}`
      : ''

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-48 w-full overflow-visible"
      role="img"
      aria-label="Tren penjualan bulan ini"
    >
      {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
        const y = padY + innerH * (1 - t)
        return (
          <line
            key={idx}
            x1={padX}
            x2={width - padX}
            y1={y}
            y2={y}
            stroke="#E6DFD3"
            strokeWidth="1"
          />
        )
      })}

      {areaPts && <polygon points={areaPts} fill="#1B263B" fillOpacity="0.08" />}

      {coords.length > 1 && (
        <polyline
          fill="none"
          stroke="#1B263B"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePts}
        />
      )}

      {coords.map((c, idx) => (
        <g key={idx}>
          <circle
            cx={c.x}
            cy={c.y}
            r="3.5"
            fill="#B85D3B"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <text
            x={c.x}
            y={height - 2}
            textAnchor="middle"
            fontSize="11"
            fill="#4E5968"
          >
            {c.tanggalLabel}
          </text>
        </g>
      ))}
    </svg>
  )
}

export default function LaporanPanel({ defaultTab = 'harian' }) {
  const todayStr = new Date().toISOString().slice(0, 10)
  const monthStr = new Date().toISOString().slice(0, 7)

  const [tab, setTab] = useState(defaultTab) // 'harian' | 'bulanan' | 'kain-laku'
  const [tanggal, setTanggal] = useState(todayStr)
  const [bulan, setBulan] = useState(monthStr)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)


  useEffect(() => {
    setTab(defaultTab)
  }, [defaultTab])

  useEffect(() => {
    setCurrentPage(1)
  }, [tab, tanggal, bulan])

  useEffect(() => {
    let active = true
    setLoading(true)
    setErrorMsg('')
    fetchLaporanData({ tanggal, bulan })
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [tanggal, bulan])

  const activeDetailRows = useMemo(
    () =>
      tab === 'bulanan' || tab === 'kain-laku'
        ? data?.bulanan?.rincianTransaksi || []
        : data?.harian?.rincianTransaksi || [],
    [data, tab]
  )

  const totalPages = Math.max(
    1,
    Math.ceil(activeDetailRows.length / rowsPerPage)
  )
  const safeCurrentPage = Math.min(currentPage, totalPages)

  const paginatedDetailRows = useMemo(() => {
    const start = (safeCurrentPage - 1) * rowsPerPage
    return activeDetailRows.slice(start, start + rowsPerPage)
  }, [activeDetailRows, safeCurrentPage, rowsPerPage])

  const changeRowsPerPage = (value) => {
    setRowsPerPage(value)
    setCurrentPage(1)
  }

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const exportCsv = () => {
    if (!data) return
    const detailRows = tab === 'bulanan' || tab === 'kain-laku' ? (data.bulanan.rincianTransaksi || []) : (data.harian.rincianTransaksi || [])
    const rows = [
      ['Tanggal','No. Transaksi','Kode Kain','Nama Kain','Warna','Kode Lot','Satuan','Jumlah','Jumlah Meter Ekuivalen','Harga Satuan (Rp)','Subtotal (Rp)','Nama Pelanggan','Nama Kasir','Username Kasir','Metode Bayar','Total Transaksi (Rp)'],
      ...detailRows.map((r) => {
        const unit = r.satuan === 'roll' ? 'Roll' : r.satuan === 'yard' ? 'Yard' : r.satuan === 'grosir' ? 'Grosir (m)' : 'Meter'
        const jumlah = r.satuan === 'roll' ? r.jumlahRoll : r.satuan === 'yard' ? (r.jumlahMeter / 0.9144).toFixed(2) : r.jumlahMeter
        return [new Date(r.tanggal).toLocaleString('id-ID'),r.nomor,r.kode,r.kain,r.warna,r.lot,unit,jumlah,r.jumlahMeter,r.hargaSatuan,r.subtotal,r.pelanggan,r.kasir,r.usernameKasir,r.metode,r.totalTransaksi]
      }),
    ]
    const quote = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
    const csvContent = '\ufeff' + rows.map((row) => row.map(quote).join(';')).join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `rincian-transaksi-${tab === 'bulanan' || tab === 'kain-laku' ? bulan : tanggal}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const maxKainOmzet = data?.harian?.perKain?.length
    ? Math.max(1, ...data.harian.perKain.map((k) => k.omzet))
    : 1

  const totalMetodeOmzet = data?.harian?.perMetode?.length
    ? Math.max(
        1,
        data.harian.perMetode.reduce((acc, m) => acc + Number(m.total), 0)
      )
    : 1

  const formattedTanggal = new Date(`${tanggal}T00:00:00`).toLocaleDateString(
    'id-ID',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
  )

  return (
    <div className="space-y-5">
      {/* Header Judul */}
      <div>
        <h1 className="text-2xl font-bold text-[#1B263B]">
          {tab === 'kain-laku' ? 'Data Kain Laku' : 'Laporan penjualan'}
        </h1>
        <p className="mt-0.5 text-sm text-[#4E5968]">
          Ringkasan yang jelas untuk keputusan toko yang lebih terarah.
        </p>
      </div>

      {/* Toolbar Tab, Tanggal/Bulan, & Ekspor */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          {tab !== 'kain-laku' && (
            <div className="inline-flex rounded-xl border border-[#E6DFD3] bg-[#EFE9DE]/60 p-1">
              <button
                type="button"
                onClick={() => setTab('harian')}
                className={`min-h-[42px] rounded-lg px-5 text-sm font-semibold transition ${
                  tab === 'harian'
                    ? 'bg-white text-[#1B263B] shadow-xs'
                    : 'text-[#4E5968] hover:text-[#1B263B]'
                }`}
              >
                Harian
              </button>
              <button
                type="button"
                onClick={() => setTab('bulanan')}
                className={`min-h-[42px] rounded-lg px-5 text-sm font-semibold transition ${
                  tab === 'bulanan'
                    ? 'bg-white text-[#1B263B] shadow-xs'
                    : 'text-[#4E5968] hover:text-[#1B263B]'
                }`}
              >
                Bulanan
              </button>
            </div>
          )}

          {tab === 'harian' ? (
            <div className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3.5 text-sm">
              <span className="text-[#4E5968]">Tanggal:</span>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="font-semibold text-[#1B263B] focus:outline-none"
              />
            </div>
          ) : (
            <div className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3.5 text-sm">
              <span className="text-[#4E5968]">Bulan:</span>
              <input
                type="month"
                value={bulan}
                onChange={(e) => setBulan(e.target.value)}
                className="font-semibold text-[#1B263B] focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1B263B] px-5 text-sm font-semibold text-white hover:bg-[#263552]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Ekspor PDF</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-5 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Ekspor Excel (CSV)</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#FDE4E1] p-4 text-sm font-medium text-[#B3261E]">
          {errorMsg}
        </div>
      )}

      {loading || !data ? (
        <div className="h-48 animate-pulse rounded-2xl border border-[#E6DFD3] bg-white" />
      ) : tab === 'harian' ? (
        <div className="space-y-5">
          {/* 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Omzet hari ini</p>
              <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                {formatRupiah(data.harian.omzet)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Transaksi</p>
              <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                {data.harian.jumlahTransaksi} transaksi
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Total meter terjual</p>
              <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                {formatMeter(data.harian.totalMeter)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Rata-rata / transaksi</p>
              <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                {formatRupiah(data.harian.rataRata)}
              </p>
            </div>
          </div>

          {/* 2 Kolom: Penjualan per kain + Metode pembayaran & Per kasir */}
          <div className="grid gap-4 lg:grid-cols-12">
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 lg:col-span-7 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#1B263B]">
                  Penjualan per kain
                </h2>
                <p className="text-xs text-[#4E5968]">{formattedTanggal}</p>
              </div>

              {data.harian.perKain.length === 0 ? (
                <p className="text-sm text-[#4E5968]">
                  Belum ada penjualan pada tanggal ini.
                </p>
              ) : (
                <div className="space-y-4">
                  {data.harian.perKain.map((k) => {
                    const pct = Math.max(
                      6,
                      Math.round((k.omzet / maxKainOmzet) * 100)
                    )
                    return (
                      <div key={k.nama} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-[#1B263B]">
                            {k.nama}
                          </span>
                          <span className="font-bold text-[#1B263B]">
                            {formatRupiah(k.omzet)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EFE9DE]">
                            <div
                              className="h-full rounded-full bg-[#1B263B]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-16 text-right text-xs text-[#4E5968]">
                            {formatMeter(k.meter)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <div className="space-y-4 lg:col-span-5">
              <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-4">
                <h2 className="text-base font-bold text-[#1B263B]">
                  Metode pembayaran
                </h2>
                {data.harian.perMetode.length === 0 ? (
                  <p className="text-sm text-[#4E5968]">Belum ada transaksi.</p>
                ) : (
                  <div className="space-y-3.5">
                    {data.harian.perMetode.map((m) => {
                      const pct = Math.round(
                        (Number(m.total) / totalMetodeOmzet) * 100
                      )
                      return (
                        <div key={m.metode} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold uppercase text-[#1B263B]">
                              {m.metode}
                            </span>
                            <span className="font-bold text-[#1B263B]">
                              {formatRupiah(m.total)}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EFE9DE]">
                              <div
                                className="h-full rounded-full bg-[#B85D3B]"
                                style={{ width: `${Math.max(5, pct)}%` }}
                              />
                            </div>
                            <span className="w-10 text-right text-xs text-[#4E5968]">
                              {pct}%
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-3">
                <h2 className="text-base font-bold text-[#1B263B]">
                  Penjualan per kasir
                </h2>
                {data.harian.perKasir.length === 0 ? (
                  <p className="text-sm text-[#4E5968]">Belum ada transaksi.</p>
                ) : (
                  <div className="space-y-2">
                    {data.harian.perKasir.map((k) => (
                      <div
                        key={k.nama}
                        className="flex justify-between rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-[#1B263B]">
                          {k.nama}
                        </span>
                        <span className="font-bold text-[#1B263B]">
                          {formatRupiah(k.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>

          <section className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white">
            <div className="border-b border-[#EEE8EE] p-5">
              <h2 className="text-base font-bold text-[#1B263B]">Rincian seluruh transaksi</h2>
              <p className="mt-1 text-xs text-[#64748B]">Setiap baris mewakili kain yang terjual dalam satu transaksi. Data ini ikut masuk ke ekspor PDF dan Excel.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] text-left text-xs">
                <thead className="bg-[#F6F3F6] text-[#64748B]"><tr>
                  {['Waktu / Kode transaksi','Kode & nama kain','Warna / Lot','Jumlah & satuan','Harga satuan','Subtotal','Pelanggan','Kasir','Metode','Bukti Pembayaran'].map((h)=><th key={h} className="px-3 py-3 font-semibold">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-[#EEE8EE]">
                  {paginatedDetailRows.map((r,idx)=>{
                    const unit = r.satuan === 'roll' ? `${r.jumlahRoll || 0} roll` : r.satuan === 'yard' ? `${(r.jumlahMeter / 0.9144).toFixed(2)} yd` : `${formatMeter(r.jumlahMeter)}`
                    return <tr key={`${r.nomor}-${idx}`} className="align-top hover:bg-[#FCFAFC]">
                      <td className="px-3 py-3"><p className="font-semibold text-[#1B263B]">{r.nomor}</p><p className="mt-1 text-[#64748B]">{new Date(r.tanggal).toLocaleString('id-ID')}</p></td>
                      <td className="px-3 py-3"><p className="font-semibold text-[#1B263B]">{r.kain}</p><p className="text-[#64748B]">{r.kode}</p></td>
                      <td className="px-3 py-3">{r.warna}<p className="text-[#64748B]">{r.lot}</p></td>
                      <td className="px-3 py-3 font-semibold">{unit}<p className="text-[#64748B] font-normal">{formatMeter(r.jumlahMeter)} ekuivalen</p></td>
                      <td className="px-3 py-3">{formatRupiah(r.hargaSatuan)}</td><td className="px-3 py-3 font-semibold">{formatRupiah(r.subtotal)}</td>
                      <td className="px-3 py-3">{r.pelanggan}</td><td className="px-3 py-3">{r.kasir}<p className="text-[#64748B]">{r.usernameKasir}</p></td><td className="px-3 py-3 uppercase">{r.metode}</td><td className="px-3 py-3">{r.buktiPembayaranUrl ? <a href={r.buktiPembayaranUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#1B263B] underline hover:opacity-70">Lihat bukti</a> : <span className="text-[#94A3B8]">-</span>}</td>
                    </tr>
                  })}
                </tbody>
              </table>
              {(data.harian.rincianTransaksi || []).length===0 && <p className="p-8 text-center text-sm text-[#64748B]">Belum ada rincian transaksi pada tanggal ini.</p>}
              {(data.harian.rincianTransaksi || []).length > 0 && (
                <PaginationControls
                  totalRows={activeDetailRows.length}
                  rowsPerPage={rowsPerPage}
                  currentPage={safeCurrentPage}
                  totalPages={totalPages}
                  onRowsPerPageChange={changeRowsPerPage}
                  onPageChange={goToPage}
                />
              )}
            </div>
          </section>

          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4 text-sm text-[#4E5968]">
            <p className="font-semibold text-[#1B263B]">
              Semua transaksi hari ini, dalam satu ringkasan.
            </p>
            <p>
              Pilih Ekspor PDF untuk dicetak, atau Ekspor Excel untuk diolah
              kembali.
            </p>
          </div>
        </div>
      ) : tab === 'bulanan' ? (
        <div className="space-y-5">
          {/* 4 KPI Cards Bulanan */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Penjualan bulan ini</p>
              <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                {formatRupiah(data.bulanan.omzet)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Total Kain Masuk</p>
              <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                {formatMeter(data.bulanan.totalMeterMasuk)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Total modal terjual</p>
              <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                {formatRupiah(data.bulanan.totalModal)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
              <p className="text-sm text-[#4E5968]">Laba kotor</p>
              <p className="mt-1 text-2xl font-bold text-[#0B6B35]">
                {formatRupiah(data.bulanan.labaKotor)}
              </p>
            </div>
          </div>

          {/* Tren Penjualan Bulan Ini */}
          <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-[#1B263B]">
                Tren penjualan bulan ini
              </h2>
              <p className="text-xs text-[#4E5968]">
                Periode {bulan} &bull; Omzet harian
              </p>
            </div>
            <MonthlyAreaChart points={data.bulanan.perHari} />
          </section>

          {/* Penjualan per Bahan (2 kolom) */}
          <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-[#1B263B]">
              Penjualan per bahan
            </h2>
            {data.bulanan.perBahan.length === 0 ? (
              <p className="text-sm text-[#4E5968]">
                Belum ada penjualan pada bulan ini.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.bulanan.perBahan.map((b) => (
                  <div
                    key={b.bahan}
                    className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-4 py-3 text-sm"
                  >
                    <span className="font-semibold text-[#1B263B]">
                      {b.bahan}
                    </span>
                    <div className="flex items-center gap-6">
                      <span className="text-[#4E5968]">
                        {formatMeter(b.meter)}
                      </span>
                      <span className="font-bold text-[#1B263B]">
                        {formatRupiah(b.omzet)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="overflow-hidden rounded-2xl border border-[#E6DFE3] bg-white">
            <div className="border-b border-[#EEE8EE] p-5"><h2 className="font-bold text-[#1B263B]">Rincian transaksi bulanan</h2><p className="text-xs text-[#64748B]">Seluruh item penjualan pada bulan {bulan}; ikut dicetak dan diekspor.</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[1100px] text-left text-xs"><thead className="bg-[#F6F3F6] text-[#64748B]"><tr>{['Tanggal / Transaksi','Kain / Kode','Jumlah','Harga','Subtotal','Pelanggan','Kasir','Metode','Bukti Pembayaran'].map((h)=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-[#EEE8EE]">{paginatedDetailRows.map((r,i)=><tr key={`${r.nomor}-${i}`}><td className="px-3 py-3"><b>{r.nomor}</b><p className="text-[#64748B]">{new Date(r.tanggal).toLocaleString('id-ID')}</p></td><td className="px-3 py-3"><b>{r.kain}</b><p className="text-[#64748B]">{r.kode} · {r.warna}</p></td><td className="px-3 py-3">{r.satuan==='roll'?`${r.jumlahRoll} roll`:r.satuan==='yard'?`${(r.jumlahMeter/0.9144).toFixed(2)} yd`:formatMeter(r.jumlahMeter)}</td><td className="px-3 py-3">{formatRupiah(r.hargaSatuan)}</td><td className="px-3 py-3 font-semibold">{formatRupiah(r.subtotal)}</td><td className="px-3 py-3">{r.pelanggan}</td><td className="px-3 py-3">{r.kasir}</td><td className="px-3 py-3 uppercase">{r.metode}</td><td className="px-3 py-3">{r.buktiPembayaranUrl ? <a href={r.buktiPembayaranUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#1B263B] underline hover:opacity-70">Lihat bukti</a> : <span className="text-[#94A3B8]">-</span>}</td></tr>)}</tbody></table>{(data.bulanan.rincianTransaksi||[]).length===0&&<p className="p-6 text-center text-sm text-[#64748B]">Belum ada transaksi pada bulan ini.</p>}{(data.bulanan.rincianTransaksi || []).length > 0 && (
                <PaginationControls
                  totalRows={activeDetailRows.length}
                  rowsPerPage={rowsPerPage}
                  currentPage={safeCurrentPage}
                  totalPages={totalPages}
                  onRowsPerPageChange={changeRowsPerPage}
                  onPageChange={goToPage}
                />
              )}</div>
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Peringkat Kain Laku */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#1B263B]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#1B263B]">
                Peringkat Kain Terlaris ({bulan})
              </h2>
            </div>
            {data.kainLaku.peringkat.length === 0 ? (
              <p className="text-sm text-[#4E5968]">
                Belum ada data penjualan pada periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#EEE8EE]">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-[#F6F3F6] text-xs uppercase tracking-wide text-[#64748B]"><tr><th className="px-4 py-3">Peringkat / Kain</th><th className="px-4 py-3 text-right">Terjual</th><th className="px-4 py-3 text-right">Omzet</th><th className="px-4 py-3 text-right">Laba kotor</th><th className="px-4 py-3">Perhatian</th></tr></thead>
                  <tbody className="divide-y divide-[#EEE8EE]">{data.kainLaku.peringkat.map((p, idx) => (
                    <tr key={p.kode} className="hover:bg-[#FCFAFC]"><td className="px-4 py-3"><p className="font-semibold text-[#1B263B]">#{idx+1} {p.nama}</p><p className="text-xs text-[#64748B]">{p.kode}</p></td><td className="px-4 py-3 text-right font-semibold">{formatMeter(p.meter)}</td><td className="px-4 py-3 text-right font-semibold">{formatRupiah(p.omzet)}</td><td className="px-4 py-3 text-right font-semibold text-[#0B6B35]">{formatRupiah(Math.round(p.laba))}</td><td className="px-4 py-3">{p.meter>0?'Terjual':'Belum terjual'}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>

          {/* Kain Tidak Laku (> 90 hari) */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="h-5 w-5 text-[#7A4300]"
                aria-hidden="true"
              />
              <h2 className="text-lg font-bold text-[#1B263B]">
                Kain Tidak Laku (&gt; 90 Hari) — Saran Promo / Obral
              </h2>
            </div>
            {data.kainLaku.tidakLaku.length === 0 ? (
              <p className="text-sm text-[#0B6B35]">
                Tidak ada kain yang mengendap lebih dari 90 hari.
              </p>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {data.kainLaku.tidakLaku.map((k) => (
                  <article key={k.id} className="overflow-hidden rounded-2xl border border-[#E9D8C4] bg-white">
                    <div className="flex gap-4 p-4">
                      {k.foto_url ? <img src={k.foto_url} alt={k.nama} className="h-20 w-20 rounded-xl object-cover"/> : <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-[#F7EFE5]"><AlertTriangle className="h-7 w-7 text-[#A66A32]"/></div>}
                      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-[#1B263B]">{k.nama}</h3><span className="rounded-full bg-[#FDE9D2] px-2.5 py-1 text-xs font-bold text-[#8A4B12]">{k.hari_tidak_laku} hari</span></div>
                        <p className="mt-1 text-xs text-[#64748B]">{k.kode} · Stok tersisa {formatMeter(k.sisa_meter)}</p>
                        <p className="mt-2 text-sm text-[#7A4300]">Saran: uji promo terbatas atau bundling terlebih dahulu sebelum obral besar.</p>
                      </div>
                    </div>
                    <div className="border-t border-[#F0E5D9] bg-[#FFFCF8] p-3">
                      <div className="flex items-start gap-2 rounded-xl bg-[#FFF0DB] p-3">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#8A4B12]" aria-hidden="true" />
                        <div>
                          <p className="text-xs font-bold text-[#8A4B12]">Rekomendasi tindak lanjut</p>
                          <p className="mt-1 text-xs leading-relaxed text-[#76532E]">Evaluasi harga dan posisi pajang. Pertimbangkan promo bundling atau diskon bertahap sebelum menetapkan obral.</p>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
