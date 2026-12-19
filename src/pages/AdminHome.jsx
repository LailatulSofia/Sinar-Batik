import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Ban,
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  FileText,
  PackagePlus,
  Scissors as ScissorsIcon,
  UsersRound,
  ChevronRight,
  Edit3,
  History,
  Home,
  Layers,
  LogOut,
  Menu,
  Package,
  Plus,
  ReceiptText,
  Save,
  Scissors,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Wallet,
  Wifi,
  X,
} from 'lucide-react'
import { formatMeter, formatRupiah, getStokStatus } from '../lib/format'
import { fetchKatalogKain } from '../lib/kasirService'
import KasirHome from './KasirHome'
import {
  catatKainKeluar,
  catatKainMasuk,
  catatKoreksiStok,
  catatSisaPotongan,
  fetchDashboardOwnerManager,
  fetchOperationalNotifications,
  markOperationalNotificationRead,
  searchGlobalApp,
  fetchKainWithModal,
  fetchLogAktivitas,
  fetchPemasokList,
  fetchPengaturanList,
  fetchStokLogs,
  prosesPermintaanVoid,
  simpanPengaturan,
  toggleStatusKain,
} from '../lib/adminService'
import { getMenusForRole, ROLE_LABELS } from '../lib/roleConfig'
import PenggunaPanel from '../components/admin/PenggunaPanel'
import KainFormModal from '../components/admin/KainFormModal'
import PemasokPanel from '../components/admin/PemasokPanel'
import PelangganPanel from '../components/admin/PelangganPanel'
import LaporanPanel from '../components/admin/LaporanPanel'
import ConfirmDialog from '../components/ConfirmDialog'

const MENU_ICONS = {
  beranda: Home,
  'data-kain': Layers,
  'stok-kain': Package,
  'kain-masuk': ArrowDownCircle,
  'kain-keluar': ArrowUpCircle,
  'kain-laku': TrendingUp,
  laporan: BarChart3,
  pemasok: Truck,
  pelanggan: UserCheck,
  pengguna: Users,
  log: ClipboardList,
  pengaturan: Settings,
  kasir: ShoppingBag,
  'kasir-transaksi': ShoppingCart,
  'kasir-daftar': ReceiptText,
  'kasir-tutup': Wallet,
}

function SalesTrendChart({ points }) {
  if (!points || points.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl bg-[#FAF7F2] text-sm text-[#4E5968]">
        Belum ada data penjualan pada periode ini.
      </div>
    )
  }

  const maxVal = Math.max(100000, ...points.map((p) => p.omzet))
  const width = 520
  const height = 160
  const padX = 24
  const padY = 18
  const innerW = width - padX * 2
  const innerH = height - padY * 2

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * innerW
    const y = padY + innerH - (p.omzet / maxVal) * innerH
    return { x, y, ...p }
  })

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ')

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full overflow-visible"
        role="img"
        aria-label="Grafik tren penjualan"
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
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          )
        })}

        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#1B263B"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="4" fill="#B85D3B" stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={c.x}
              y={height - 2}
              textAnchor="middle"
              fontSize="11"
              fill="#4E5968"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}


function SettingsField({ value, update, label, setting, fallback = '', placeholder = '', type = 'text', hint = '' }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-[#334155]">{label}</span>
      <input type={type} value={value(setting, fallback)} placeholder={placeholder}
        onChange={(e) => update(setting, e.target.value)}
        className="min-h-[44px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm text-[#1B263B] outline-none transition focus:border-[#7A2D70] focus:ring-2 focus:ring-[#7A2D70]/10" />
      {hint && <span className="block text-xs text-[#64748B]">{hint}</span>}
    </label>
  )
}

function SettingsToggle({ label, checked, onChange, description }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-2">
      <span><span className="block text-sm font-semibold text-[#1B263B]">{label}</span>{description && <span className="block text-xs text-[#64748B]">{description}</span>}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-[#7A2D70]" />
    </label>
  )
}

export default function AdminHome({
  user,
  activeRoute,
  onNavigate,
  onLogout,
}) {
  const menus = useMemo(() => getMenusForRole(user.peran), [user.peran])
  const isAdminGudang = user.peran === 'admin_gudang'
  const isOwner = user.peran === 'owner'
  const canManageMaster = user.peran === 'owner' || user.peran === 'manager'

  const [confirmLogout, setConfirmLogout] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [selectedNotification, setSelectedNotification] = useState(null)
  const [trendMode, setTrendMode] = useState('7hari') // '7hari' | 'bulan'

  const [kainList, setKainList] = useState([])
  const [pemasokList, setPemasokList] = useState([])
  const [stokLogs, setStokLogs] = useState([])
  const [logs, setLogs] = useState([])
  const [pengaturanList, setPengaturanList] = useState([])
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  // Filter Stok Kain
  const [stokBahanFilter, setStokBahanFilter] = useState('Semua')
  const [stokWarnaFilter, setStokWarnaFilter] = useState('Semua')
  const [stokStatusFilter, setStokStatusFilter] = useState('Semua')
  const [stokSubMode, setStokSubMode] = useState('daftar') // daftar | masuk | keluar | koreksi | potongan

  // Modal Tambah/Ubah Kain
  const [kainModalOpen, setKainModalOpen] = useState(false)
  const [editingKain, setEditingKain] = useState(null)
  const [toggleKainTarget, setToggleKainTarget] = useState(null)

  // Persetujuan Void/Retur
  const [voidModal, setVoidModal] = useState(null)
  const [voidReturnStock, setVoidReturnStock] = useState(false)
  const [voidNote, setVoidNote] = useState('')

  // Form Kain Masuk / Keluar / Koreksi / Sisa Potongan
  const [selectedKainId, setSelectedKainId] = useState('')
  const [selectedLotId, setSelectedLotId] = useState('')
  const [selectedPemasokId, setSelectedPemasokId] = useState('')
  const [jumlahMeter, setJumlahMeter] = useState('')
  const [keterangan, setKeterangan] = useState('')
  const [confirmStockAction, setConfirmStockAction] = useState(null)

  // Pengaturan Draft
  const [settingsDraft, setSettingsDraft] = useState({})

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const kainData = canManageMaster
        ? await fetchKainWithModal()
        : await fetchKatalogKain(false)
      setKainList(kainData)

      if (kainData.length > 0 && !selectedKainId) {
        setSelectedKainId(kainData[0].id)
        setSelectedLotId(kainData[0].warna_lot?.[0]?.id || '')
      }

      if (canManageMaster) {
        if (activeRoute === 'beranda') {
          // Notifikasi bersifat pelengkap: kegagalan tabel status baca tidak boleh
          // menggagalkan pemuatan Beranda maupun ringkasan omzet.
          const [dashboardResult, notificationResult] = await Promise.allSettled([
            fetchDashboardOwnerManager(),
            fetchOperationalNotifications(user.id),
          ])
          if (dashboardResult.status === 'fulfilled') {
            setDashboard(dashboardResult.value)
          } else {
            throw dashboardResult.reason
          }
          setNotifications(
            notificationResult.status === 'fulfilled' ? notificationResult.value : []
          )
        }
        if (activeRoute === 'stok-kain' || activeRoute === 'beranda') {
          setPemasokList(await fetchPemasokList())
        }
        if (activeRoute === 'stok-kain') {
          setStokLogs(await fetchStokLogs())
        }
        if (activeRoute === 'log') {
          setLogs(await fetchLogAktivitas())
        }
        if (activeRoute === 'pengaturan' && isOwner) {
          const rows = await fetchPengaturanList()
          setPengaturanList(rows)
          const draft = {}
          rows.forEach((r) => {
            draft[r.kunci] = r.nilai
          })
          setSettingsDraft(draft)
        }
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message })
    } finally {
      setLoading(false)
    }
  }, [activeRoute, canManageMaster, isOwner, selectedKainId, user.id])

  useEffect(() => {
    setFeedback({ type: '', text: '' })
    loadData()
  }, [activeRoute])

  useEffect(() => {
    const query = globalSearch.trim()
    if (query.length < 2) { setSearchResults([]); setSearchLoading(false); return }
    let alive = true
    setSearchLoading(true)
    const timer = setTimeout(async () => {
      try {
        const results = await searchGlobalApp(query)
        if (alive) setSearchResults(results)
      } catch {
        if (alive) setSearchResults([])
      } finally { if (alive) setSearchLoading(false) }
    }, 250)
    return () => { alive = false; clearTimeout(timer) }
  }, [globalSearch])

  const selectedKainObj = useMemo(
    () => kainList.find((k) => k.id === selectedKainId) || null,
    [kainList, selectedKainId]
  )

  const lowStockKain = useMemo(
    () =>
      kainList.filter(
        (k) =>
          k.aktif !== false && Number(k.sisa_meter) <= Number(k.minimum_meter)
      ),
    [kainList]
  )

  const menipisCount = useMemo(
    () =>
      kainList.filter(
        (k) =>
          k.aktif !== false &&
          Number(k.sisa_meter) > 0 &&
          Number(k.sisa_meter) <= Number(k.minimum_meter)
      ).length,
    [kainList]
  )

  const habisCount = useMemo(
    () =>
      kainList.filter(
        (k) => k.aktif !== false && Number(k.sisa_meter) <= 0
      ).length,
    [kainList]
  )

  const totalStokMeter = useMemo(
    () => kainList.reduce((acc, k) => acc + Number(k.sisa_meter || 0), 0),
    [kainList]
  )

  const warnaOptions = useMemo(() => {
    const set = new Set()
    kainList.forEach((k) => {
      ;(k.warna_lot || []).forEach((w) => set.add(w.nama_warna))
    })
    return ['Semua', ...Array.from(set).sort()]
  }, [kainList])

  const filteredStokKain = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    return kainList.filter((k) => {
      if (stokBahanFilter !== 'Semua' && k.bahan !== stokBahanFilter) {
        return false
      }
      if (
        stokWarnaFilter !== 'Semua' &&
        !(k.warna_lot || []).some((w) => w.nama_warna === stokWarnaFilter)
      ) {
        return false
      }
      const st = getStokStatus(k.sisa_meter, k.minimum_meter).label
      if (stokStatusFilter !== 'Semua' && st !== stokStatusFilter) {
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
  }, [kainList, globalSearch, stokBahanFilter, stokWarnaFilter, stokStatusFilter])

  const handleConfirmStockSubmit = async () => {
    if (!confirmStockAction) return
    setFeedback({ type: '', text: '' })
    try {
      if (confirmStockAction === 'masuk') {
        await catatKainMasuk({
          actor: user,
          kainId: selectedKainId,
          warnaLotId: selectedLotId,
          pemasokId: isAdminGudang ? null : selectedPemasokId || null,
          jumlahMeter,
          keterangan,
        })
        setFeedback({
          type: 'success',
          text: `Kain Masuk sebanyak ${jumlahMeter} m berhasil dicatat.`,
        })
      } else if (confirmStockAction === 'keluar') {
        await catatKainKeluar({
          actor: user,
          kainId: selectedKainId,
          warnaLotId: selectedLotId,
          jumlahMeter,
          alasan: keterangan,
        })
        setFeedback({
          type: 'success',
          text: `Kain Keluar sebanyak ${jumlahMeter} m berhasil dicatat.`,
        })
      } else if (confirmStockAction === 'koreksi') {
        await catatKoreksiStok({
          kainId: selectedKainId,
          warnaLotId: selectedLotId,
          sisaAktual: jumlahMeter,
          alasan: keterangan,
        })
        setFeedback({
          type: 'success',
          text: `Koreksi stok berhasil disimpan dan dicatat di riwayat.`,
        })
      } else if (confirmStockAction === 'potongan') {
        await catatSisaPotongan({
          kainId: selectedKainId,
          warnaLotId: selectedLotId,
          jumlahMeter,
          keterangan,
        })
        setFeedback({
          type: 'success',
          text: `Sisa potongan ${jumlahMeter} m berhasil dicatat.`,
        })
      }

      setJumlahMeter('')
      setKeterangan('')
      setConfirmStockAction(null)
      setStokSubMode('daftar')
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', text: err.message })
      setConfirmStockAction(null)
    }
  }

  const handleProcessVoid = async (keputusan) => {
    if (!voidModal) return
    setFeedback({ type: '', text: '' })
    try {
      await prosesPermintaanVoid({
        voidId: voidModal.id,
        keputusan,
        kembalikanStok: keputusan === 'disetujui' ? voidReturnStock : false,
        catatanAdmin: voidNote,
      })
      setFeedback({
        type: 'success',
        text: `Permintaan ${voidModal.jenis} berhasil ${keputusan}.`,
      })
      setVoidModal(null)
      setVoidReturnStock(false)
      setVoidNote('')
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', text: err.message })
    }
  }

  const handleToggleKain = async () => {
    if (!toggleKainTarget) return
    try {
      await toggleStatusKain({
        actor: user,
        kainId: toggleKainTarget.id,
        aktif: !toggleKainTarget.aktif,
      })
      setFeedback({
        type: 'success',
        text: `Kain ${toggleKainTarget.nama} berhasil ${
          toggleKainTarget.aktif ? 'dinonaktifkan' : 'diaktifkan'
        }.`,
      })
      setToggleKainTarget(null)
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', text: err.message })
      setToggleKainTarget(null)
    }
  }

  const activeMenuLabel =
    menus.find((m) => m.key === activeRoute)?.label || 'Beranda'

  const userInitials = useMemo(() => {
    const parts = (user.nama || 'SB').trim().split(/\s+/)
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('')
  }, [user.nama])

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  )

  const notificationCount = notifications.filter((item) => !item.read).length

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between border-r border-[#E6DFD3] bg-white p-4 text-[#1B263B]">
      <div className="space-y-5">
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B263B] text-[#E5C687]">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-[#1B263B]">
                Sinar Batik
              </p>
              <p className="text-xs text-[#4E5968]">
                {ROLE_LABELS[user.peran] || 'Toko Kain'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-2 text-[#4E5968] hover:bg-[#FAF7F2] lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Menu Utama */}
        <div>
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Menu Utama
          </p>
          <nav aria-label="Menu utama" className="space-y-1">
            {menus.map((menu) => {
              const Icon = MENU_ICONS[menu.key] || Home
              const active = activeRoute === menu.key
              return (
                <button
                  key={menu.key}
                  type="button"
                  onClick={() => {
                    onNavigate(menu.key)
                    setMobileMenuOpen(false)
                  }}
                  className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#1B263B] text-white shadow-xs'
                      : 'text-[#334155] hover:bg-[#FAF7F2] hover:text-[#1B263B]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{menu.label}</span>
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Tombol Keluar di Bawah Sidebar */}
      <div className="border-t border-[#E6DFD3] pt-3">
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-[#B3261E] hover:bg-[#FDE4E1]"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#FAF7F2]">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 lg:block print:hidden">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarContent()}
        </div>
      </aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Area Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Profesional */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD3] bg-white px-4 py-3 sm:px-6 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] text-[#1B263B] lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="text-sm font-medium text-[#4E5968]">
              Ruang kerja /{' '}
              <span className="font-semibold text-[#1B263B]">
                {activeMenuLabel}
              </span>
            </p>
          </div>

          {/* Search Bar Global */}
          <div className="relative order-3 w-full md:order-2 md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
            <input type="search" value={globalSearch} onFocus={() => setSearchOpen(true)} onChange={(e) => { setGlobalSearch(e.target.value); setSearchOpen(true) }} onKeyDown={(e) => { if (e.key === 'Escape') setSearchOpen(false); if (e.key === 'Enter' && searchResults[0]) { onNavigate(searchResults[0].route); setSearchOpen(false) } }} placeholder="Cari kain, transaksi, pelanggan, pemasok, pengguna..." className="min-h-[44px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] pr-4 pl-10 text-sm text-[#1B263B] placeholder:text-[#7A8494] focus:border-[#7A2D70] focus:bg-white focus:outline-none" />
            {searchOpen && globalSearch.trim().length >= 2 && <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[420px] overflow-y-auto rounded-2xl border border-[#E6DFE4] bg-white p-2 shadow-xl">
              <div className="flex items-center justify-between px-2 py-1.5 text-xs text-[#64748B]"><span>{searchLoading ? 'Mencari di seluruh aplikasi…' : `${searchResults.length} hasil ditemukan`}</span><button type="button" onClick={()=>{setSearchOpen(false);setGlobalSearch('')}} className="font-semibold text-[#7A2D70]">Tutup</button></div>
              {searchResults.length ? searchResults.map((item)=>{ const q=globalSearch.trim(); const idx=item.title.toLowerCase().indexOf(q.toLowerCase()); return <button key={`${item.type}-${item.id}`} type="button" onClick={()=>{onNavigate(item.route);setSearchOpen(false);if(item.route==='stok-kain'||item.route==='data-kain')setGlobalSearch(q)}} className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#F8F1F7]"><span className="mt-0.5 rounded-lg bg-[#F2E7F1] p-2 text-[#7A2D70]"><Search className="h-4 w-4"/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#1B263B]">{idx>=0?<>{item.title.slice(0,idx)}<mark className="rounded bg-yellow-200 px-0.5">{item.title.slice(idx,idx+q.length)}</mark>{item.title.slice(idx+q.length)}</>:item.title}</span><span className="block truncate text-xs text-[#64748B]">{item.type} · {item.subtitle}</span></span><ChevronRight className="mt-1 h-4 w-4 text-[#94A3B8]"/></button>}) : !searchLoading && <p className="px-3 py-5 text-center text-sm text-[#64748B]">Tidak ditemukan hasil untuk “{globalSearch}”.</p>}
            </div>}
          </div>

          {/* Status & Profil */}
          <div className="order-2 flex items-center gap-2.5 md:order-3">
            <span className="hidden items-center gap-1.5 rounded-xl bg-[#DCF5E5] px-3 py-2 text-xs font-semibold text-[#0B6B35] sm:inline-flex">
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Online</span>
            </span>

            <button type="button" onClick={async () => { if (activeRoute !== 'beranda') onNavigate('beranda'); try { setNotifications(await fetchOperationalNotifications(user.id)) } catch { setNotifications([]) } setNotificationOpen((v)=>!v) }} className="relative inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D9D2C5] bg-white px-3 text-xs font-semibold text-[#1B263B] hover:bg-[#FAF7F2]">
              <Bell className="h-4 w-4 text-[#B85D3B]" aria-hidden="true" /><span>Notifikasi</span>
              {notificationCount>0&&<span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B3261E] px-1 text-[10px] font-bold text-white">{notificationCount}</span>}
            </button>

            <div className="hidden items-center gap-2.5 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-1.5 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1B263B] text-xs font-bold text-white">
                {userInitials}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-bold text-[#1B263B]">{user.nama}</p>
                <p className="text-[11px] text-[#4E5968]">
                  {ROLE_LABELS[user.peran] || user.peran}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 sm:p-6">
          {feedback.text && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-2.5 rounded-xl p-4 text-sm font-medium ${
                feedback.type === 'error'
                  ? 'border border-[#E5A9A3] bg-[#FDE4E1] text-[#B3261E]'
                  : 'bg-[#DCF5E5] text-[#0B6B35]'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* KASIR: Transaksi Baru, Daftar Transaksi, Tutup Shift */}
          {activeRoute.startsWith('kasir-') && (
            <KasirHome
              user={user}
              onLogout={onLogout}
              embedded
              activeRoute={activeRoute}
              onNavigate={onNavigate}
            />
          )}

          {/* BERANDA */}
          {activeRoute === 'beranda' && (
            <div className="space-y-5">
              {/* Baris Judul + Tombol Utama */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#1B263B]">
                    Selamat datang, {user.nama}
                  </h1>
                  <p className="mt-0.5 text-sm text-[#4E5968]">
                    {todayFormatted} &bull; Ringkasan toko hari ini
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => { setStokSubMode('masuk'); onNavigate('stok-kain') }}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B263B] px-5 text-sm font-semibold text-white hover:bg-[#263552]"
                >
                  <ArrowDownCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Catat Kain Masuk</span>
                </button>
              </div>

              {canManageMaster && dashboard && (
                <>
                  {/* 4 KPI Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-sm text-[#4E5968]">Omzet hari ini</p>
                      <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                        {formatRupiah(dashboard.omzetHariIni)}
                      </p>
                      <p className="mt-1 text-xs text-[#0B6B35]">
                        Data transaksi aktif hari ini
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-sm text-[#4E5968]">Transaksi</p>
                      <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                        {dashboard.jumlahTransaksi} transaksi
                      </p>
                      <p className="mt-1 text-xs text-[#4E5968]">
                        Tidak termasuk yang dibatalkan
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-sm text-[#4E5968]">Meter terjual</p>
                      <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                        {formatMeter(dashboard.totalMeterTerjual)}
                      </p>
                      <p className="mt-1 text-xs text-[#4E5968]">
                        Akumulasi eceran, grosir, &amp; roll
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-sm text-[#4E5968]">Kain terlaris</p>
                      <p className="mt-1 truncate text-xl font-bold text-[#B85D3B]">
                        {dashboard.kainTerlarisHariIni}
                      </p>
                      <p className="mt-1 text-xs text-[#4E5968]">
                        Berdasarkan meter terjual hari ini
                      </p>
                    </div>
                  </div>

                  {/* Klik Cepat: kartu aksi dengan ikon dan deskripsi */}
                  <section className="space-y-3">
                    <div><h2 className="text-base font-bold text-[#1B263B]">Akses cepat</h2><p className="text-xs text-[#64748B]">Pilih pekerjaan yang ingin dilakukan.</p></div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {[
                        {title:'Catat kain masuk',desc:'Tambahkan stok dari pemasok.',icon:ArrowDownCircle,tone:'bg-[#E5F5EC] text-[#167447]',action:()=>{setStokSubMode('masuk');onNavigate('stok-kain')}},
                        {title:'Catat kain keluar',desc:'Catat pemakaian atau pengeluaran stok.',icon:ArrowUpCircle,tone:'bg-[#FFF0E8] text-[#B85D3B]',action:()=>{setStokSubMode('keluar');onNavigate('stok-kain')}},
                        {title:'Tambah data kain',desc:'Daftarkan jenis kain dan variannya.',icon:PackagePlus,tone:'bg-[#EAF0FA] text-[#34517E]',action:()=>{setKainModalOpen(true);onNavigate('data-kain')}},
                        {title:'Lihat laporan',desc:'Periksa omzet dan rincian transaksi.',icon:FileText,tone:'bg-[#F2EAF5] text-[#7A2D70]',action:()=>onNavigate('laporan')},
                        {title:'Stok menipis',desc:`${menipisCount} jenis kain perlu diperiksa.`,icon:AlertTriangle,tone:'bg-[#FFF5D9] text-[#946200]',action:()=>{setStokStatusFilter('Menipis');onNavigate('stok-kain')}},
                        {title:'Kelola pemasok',desc:'Lihat kontak dan data pemasok.',icon:Truck,tone:'bg-[#E8F3F5] text-[#28717D]',action:()=>onNavigate('pemasok')},
                      ].map((item)=>{const Icon=item.icon;return <button key={item.title} type="button" onClick={item.action} className="group flex min-h-[112px] items-center gap-4 rounded-2xl border border-[#E6DFE4] bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-[#C9A7C3] hover:shadow-md"><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}><Icon className="h-6 w-6"/></span><span className="min-w-0 flex-1"><span className="block font-bold text-[#1B263B]">{item.title}</span><span className="mt-1 block text-xs leading-relaxed text-[#64748B]">{item.desc}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-[#A8A0A8] transition group-hover:translate-x-1"/></button>})}
                    </div>
                  </section>

                  {/* Tren Penjualan & Kain Laku Bulan Ini */}
                  <div className="grid gap-4 lg:grid-cols-12">
                    <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 lg:col-span-7 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold text-[#1B263B]">
                            Tren penjualan
                          </h2>
                          <p className="text-xs text-[#4E5968]">
                            Omzet transaksi nyata dari Supabase
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setTrendMode('7hari')}
                            className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold ${
                              trendMode === '7hari'
                                ? 'bg-[#1B263B] text-white'
                                : 'border border-[#D9D2C5] bg-[#FAF7F2] text-[#1B263B]'
                            }`}
                          >
                            7 Hari
                          </button>
                          <button
                            type="button"
                            onClick={() => setTrendMode('bulan')}
                            className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold ${
                              trendMode === 'bulan'
                                ? 'bg-[#1B263B] text-white'
                                : 'border border-[#D9D2C5] bg-[#FAF7F2] text-[#1B263B]'
                            }`}
                          >
                            Bulan Ini
                          </button>
                        </div>
                      </div>

                      <SalesTrendChart
                        points={
                          trendMode === '7hari'
                            ? dashboard.trend7Hari
                            : dashboard.trendBulanIni
                        }
                      />
                    </section>

                    <section className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-white p-5 lg:col-span-5 space-y-4">
                      <div className="space-y-3">
                        <h2 className="text-base font-bold text-[#1B263B]">
                          Kain Laku Bulan Ini
                        </h2>
                        {dashboard.topKainBulanIni.length === 0 ? (
                          <p className="text-sm text-[#4E5968]">
                            Belum ada transaksi bulan ini.
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {dashboard.topKainBulanIni.map((item) => (
                              <div
                                key={item.nama}
                                className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                              >
                                <span className="font-semibold text-[#1B263B]">
                                  {item.nama}
                                </span>
                                <span className="font-bold text-[#1B263B]">
                                  {formatMeter(item.meter)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate('kain-laku')}
                        className="min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-white text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                      >
                        Lihat Kain Laku
                      </button>
                    </section>
                  </div>

                  {/* Menunggu Persetujuan & Stok Perlu Perhatian */}
                  <div className="grid gap-4 lg:grid-cols-12">
                    <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 lg:col-span-6 space-y-3">
                      <h2 className="text-base font-bold text-[#1B263B]">
                        Menunggu Persetujuan ({dashboard.pendingVoids.length})
                      </h2>
                      {dashboard.pendingVoids.length === 0 ? (
                        <p className="text-sm text-[#4E5968]">
                          Tidak ada pengajuan void atau retur yang menunggu.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {dashboard.pendingVoids.map((v) => (
                            <div
                              key={v.id}
                              className="rounded-xl border border-[#E5A9A3] bg-[#FFF8F7] p-4 space-y-2.5"
                            >
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-bold text-[#1B263B]">
                                  {v.jenis.toUpperCase()} {v.transaksi?.nomor_transaksi}
                                </span>
                                <span className="font-bold text-[#B3261E]">
                                  {formatRupiah(v.transaksi?.total_harga)}
                                </span>
                              </div>
                              <p className="text-sm text-[#4E5968]">
                                {v.profiles?.nama}: {v.alasan} &bull; Keputusan
                                dicatat di Log Aktivitas.
                              </p>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVoidModal(v)
                                    setVoidReturnStock(true)
                                    setVoidNote('')
                                  }}
                                  className="min-h-[48px] rounded-xl bg-[#1B263B] text-sm font-semibold text-white hover:bg-[#263552]"
                                >
                                  Setujui
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVoidModal(v)
                                    setVoidReturnStock(false)
                                    setVoidNote('')
                                  }}
                                  className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-white text-sm font-semibold text-[#B3261E] hover:bg-[#FDE4E1]"
                                >
                                  Tolak / Tinjau
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 lg:col-span-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-[#1B263B]">
                          Stok Perlu Perhatian ({lowStockKain.length})
                        </h2>
                        <button
                          type="button"
                          onClick={() => onNavigate('stok-kain')}
                          className="text-xs font-semibold text-[#B85D3B] hover:underline"
                        >
                          Lihat Semua
                        </button>
                      </div>
                      {lowStockKain.length === 0 ? (
                        <p className="text-sm text-[#0B6B35]">
                          Semua stok kain dalam kondisi aman.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {lowStockKain.slice(0, 5).map((k) => {
                            const st = getStokStatus(
                              k.sisa_meter,
                              k.minimum_meter
                            )
                            return (
                              <div
                                key={k.id}
                                className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 text-sm"
                              >
                                <span className="font-semibold text-[#1B263B]">
                                  {k.nama}
                                </span>
                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-medium text-[#4E5968]">
                                    {k.sisa_meter} / {k.minimum_meter} m
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${st.bg} ${st.text}`}
                                  >
                                    {st.key === 'habis' ? (
                                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : (
                                      <AlertTriangle
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>{st.label}</span>
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </section>
                  </div>

                  {/* 4 Kartu Ringkasan Bawah */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => onNavigate('stok-kain')}
                      className="rounded-2xl border border-[#E6DFD3] bg-white p-4 text-left hover:border-[#1B263B]"
                    >
                      <p className="text-sm font-semibold text-[#1B263B]">Stok</p>
                      <p className="mt-1 text-xs text-[#4E5968]">
                        {kainList.length} jenis &bull; {formatMeter(totalStokMeter)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('kain-laku')}
                      className="rounded-2xl border border-[#E6DFD3] bg-white p-4 text-left hover:border-[#1B263B]"
                    >
                      <p className="text-sm font-semibold text-[#1B263B]">
                        Kain Laku
                      </p>
                      <p className="mt-1 text-xs text-[#4E5968]">
                        {formatMeter(dashboard.meterBulanIni)} bulan ini
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('laporan')}
                      className="rounded-2xl border border-[#E6DFD3] bg-white p-4 text-left hover:border-[#1B263B]"
                    >
                      <p className="text-sm font-semibold text-[#1B263B]">
                        Laporan
                      </p>
                      <p className="mt-1 text-xs text-[#4E5968]">
                        {formatRupiah(dashboard.omzetBulanIni)} bulan ini
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('pemasok')}
                      className="rounded-2xl border border-[#E6DFD3] bg-white p-4 text-left hover:border-[#1B263B]"
                    >
                      <p className="text-sm font-semibold text-[#1B263B]">
                        Pemasok
                      </p>
                      <p className="mt-1 text-xs text-[#4E5968]">
                        {dashboard.pemasokAktifCount} pemasok aktif
                      </p>
                    </button>
                  </div>
                </>
              )}

              {/* Tampilan Beranda Khusus Admin Gudang (hanya Kain Menipis) */}
              {isAdminGudang && (
                <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className="h-5 w-5 text-[#7A4300]"
                        aria-hidden="true"
                      />
                      <h2 className="text-lg font-bold text-[#1B263B]">
                        Kain Menipis &amp; Habis ({lowStockKain.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStokStatusFilter('Menipis')
                        onNavigate('stok-kain')
                      }}
                      className="min-h-[48px] rounded-xl border border-[#D9D2C5] px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                    >
                      Lihat di Stok Kain
                    </button>
                  </div>

                  {lowStockKain.length === 0 ? (
                    <p className="text-base text-[#0B6B35]">
                      Semua stok kain dalam kondisi aman.
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {lowStockKain.map((k) => {
                        const st = getStokStatus(k.sisa_meter, k.minimum_meter)
                        return (
                          <div
                            key={k.id}
                            className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-4"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold text-[#B85D3B]">
                                  {k.kode} &bull; Rak {k.rak}
                                </p>
                                <p className="text-base font-bold text-[#1B263B]">
                                  {k.nama}
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${st.bg} ${st.text}`}
                              >
                                {st.key === 'habis' ? (
                                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <AlertTriangle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>{st.label}</span>
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-[#4E5968]">
                              Sisa Meter:{' '}
                              <span className="font-bold text-[#1B263B]">
                                {formatMeter(k.sisa_meter)}
                              </span>{' '}
                              (Min: {formatMeter(k.minimum_meter)})
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* DATA KAIN (Owner, Manager & Admin Gudang; Admin Gudang read-only) */}
          {activeRoute === 'data-kain' && (canManageMaster || isAdminGudang) && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#1B263B]">
                    Data Kain ({kainList.length})
                  </h1>
                  <p className="text-sm text-[#4E5968]">
                    {canManageMaster
                      ? 'Kelola master kain, harga modal, eceran, grosir, roll, dan varian warna/lot.'
                      : 'Lihat data kain dan detail stok untuk mendukung pekerjaan gudang.'}
                  </p>
                </div>
                {canManageMaster && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingKain(null)
                      setKainModalOpen(true)
                    }}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B263B] px-5 text-sm font-semibold text-white hover:bg-[#263552]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambah Kain Baru</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#E6DFD3] bg-white">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-xs font-semibold uppercase text-[#4E5968]">
                    <tr>
                      <th className="px-4 py-3.5">Kain / Kode</th>
                      <th className="px-4 py-3.5">Bahan &amp; Rak</th>
                      {canManageMaster && <th className="px-4 py-3.5">Modal / m</th>}
                      <th className="px-4 py-3.5">Eceran / Grosir</th>
                      <th className="px-4 py-3.5">Roll</th>
                      <th className="px-4 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DFD3]">
                    {filteredStokKain.map((k) => {
                      const modalHarga = Array.isArray(k.kain_modal)
                        ? k.kain_modal[0]?.modal_per_meter
                        : k.kain_modal?.modal_per_meter
                      const firstHex = k.warna_lot?.[0]?.hex_warna || '#1B263B'
                      return (
                        <tr
                          key={k.id}
                          className={k.aktif === false ? 'opacity-55' : ''}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span
                                className="h-9 w-9 shrink-0 rounded-lg border border-[#D9D2C5]"
                                style={{ backgroundColor: firstHex }}
                              />
                              <div>
                                <p className="font-bold text-[#1B263B]">
                                  {k.nama}
                                </p>
                                <p className="text-xs text-[#4E5968]">
                                  {k.kode} &bull; {k.lebar_cm} cm
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-[#4E5968]">
                            {k.bahan} &bull; Rak {k.rak}
                          </td>
                          {canManageMaster && (
                            <td className="px-4 py-3.5 font-semibold text-[#1B263B]">
                              {formatRupiah(modalHarga || 0)}
                            </td>
                          )}
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#1B263B]">
                              {formatRupiah(k.harga_eceran)}/m
                            </p>
                            <p className="text-xs text-[#4E5968]">
                              Grosir {formatRupiah(k.harga_grosir)}/m (≥{' '}
                              {k.grosir_min_meter}m)
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#1B263B]">
                              {formatRupiah(k.harga_roll)}
                            </p>
                            <p className="text-xs text-[#4E5968]">
                              Isi {k.isi_roll_meter} m
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {canManageMaster ? (
                              <div className="inline-flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingKain(k)
                                    setKainModalOpen(true)
                                  }}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#D9D2C5] bg-white px-3 text-xs font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                                >
                                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Ubah</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setToggleKainTarget(k)}
                                  className="min-h-[40px] rounded-xl border border-[#D9D2C5] bg-white px-3 text-xs font-semibold text-[#B3261E] hover:bg-[#FDE4E1]"
                                >
                                  {k.aktif === false ? 'Aktifkan' : 'Nonaktifkan'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-[#64748B]">Lihat saja</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STOK KAIN (Sesuai layout Figma: 3 summary card + filter pill + tabel + riwayat) */}
          {activeRoute === 'stok-kain' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#1B263B]">Stok Kain</h1>
                  <p className="text-sm text-[#4E5968]">
                    Pantau {kainList.length} jenis kain dan setiap lot warna
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => { setStokSubMode('koreksi'); setJumlahMeter(''); setKeterangan('') }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span>Koreksi Stok</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStokSubMode('potongan'); setJumlahMeter(''); setKeterangan('') }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                  >
                    <Scissors className="h-4 w-4" aria-hidden="true" />
                    <span>Sisa Potongan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStokSubMode('masuk'); setJumlahMeter(''); setKeterangan('') }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1B263B] px-5 text-sm font-semibold text-white hover:bg-[#263552]"
                  >
                    <ArrowDownCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Catat Kain Masuk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStokSubMode('keluar'); setJumlahMeter(''); setKeterangan('') }}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                  >
                    <ArrowUpCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Catat Kain Keluar</span>
                  </button>
                </div>
              </div>

              {stokSubMode === 'daftar' ? (
                <>
                  {/* 3 Kartu Ringkasan */}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-sm text-[#4E5968]">Jenis kain</p>
                      <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                        {kainList.length} jenis
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-sm text-[#4E5968]">Total stok</p>
                      <p className="mt-1 text-2xl font-bold text-[#1B263B]">
                        {formatMeter(totalStokMeter)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
                      <p className="text-sm text-[#4E5968]">Perlu perhatian</p>
                      <p className="mt-1 text-2xl font-bold text-[#B85D3B]">
                        {menipisCount} Menipis &bull; {habisCount} Habis
                      </p>
                    </div>
                  </div>

                  {/* Bar Filter Pill */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStokStatusFilter('Semua')}
                      className={`min-h-[44px] rounded-xl px-4 text-sm font-semibold ${
                        stokStatusFilter === 'Semua'
                          ? 'bg-[#1B263B] text-white'
                          : 'border border-[#D9D2C5] bg-white text-[#1B263B]'
                      }`}
                    >
                      Semua ({kainList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStokStatusFilter('Menipis')}
                      className={`min-h-[44px] rounded-xl px-4 text-sm font-semibold ${
                        stokStatusFilter === 'Menipis'
                          ? 'bg-[#1B263B] text-white'
                          : 'border border-[#D9D2C5] bg-white text-[#1B263B]'
                      }`}
                    >
                      Menipis ({menipisCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStokStatusFilter('Habis')}
                      className={`min-h-[44px] rounded-xl px-4 text-sm font-semibold ${
                        stokStatusFilter === 'Habis'
                          ? 'bg-[#1B263B] text-white'
                          : 'border border-[#D9D2C5] bg-white text-[#1B263B]'
                      }`}
                    >
                      Habis ({habisCount})
                    </button>

                    <select
                      value={stokBahanFilter}
                      onChange={(e) => setStokBahanFilter(e.target.value)}
                      aria-label="Filter bahan"
                      className="min-h-[44px] rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm font-medium text-[#1B263B]"
                    >
                      <option value="Semua">Bahan: Semua</option>
                      {[
                        'Katun',
                        'Rayon',
                        'Linen',
                        'Satin',
                        'Denim',
                        'Drill',
                        'Batik',
                        'Seragam',
                        'Lainnya',
                      ].map((b) => (
                        <option key={b} value={b}>
                          Bahan: {b}
                        </option>
                      ))}
                    </select>

                    <select
                      value={stokWarnaFilter}
                      onChange={(e) => setStokWarnaFilter(e.target.value)}
                      aria-label="Filter warna"
                      className="min-h-[44px] rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm font-medium text-[#1B263B]"
                    >
                      {warnaOptions.map((w) => (
                        <option key={w} value={w}>
                          {w === 'Semua' ? 'Warna: Semua' : `Warna: ${w}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tabel Stok Kain */}
                  <div className="overflow-x-auto rounded-2xl border border-[#E6DFD3] bg-white">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-xs font-semibold uppercase text-[#4E5968]">
                        <tr>
                          <th className="px-4 py-3.5">Kain / Kode</th>
                          <th className="px-4 py-3.5">Bahan</th>
                          <th className="px-4 py-3.5">Rak</th>
                          <th className="px-4 py-3.5">Sisa / Min.</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6DFD3]">
                        {filteredStokKain.map((k) => {
                          const st = getStokStatus(k.sisa_meter, k.minimum_meter)
                          const firstHex = k.warna_lot?.[0]?.hex_warna || '#1B263B'
                          return (
                            <tr key={k.id} className="hover:bg-[#FAF7F2]/60">
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-3">
                                  <span
                                    className="h-9 w-9 shrink-0 rounded-lg border border-[#D9D2C5]"
                                    style={{ backgroundColor: firstHex }}
                                  />
                                  <div>
                                    <p className="font-bold text-[#1B263B]">
                                      {k.nama}
                                    </p>
                                    <p className="text-xs text-[#4E5968]">
                                      {k.kode} &bull;{' '}
                                      {(k.warna_lot || [])
                                        .map((w) => `${w.nama_warna} (${w.sisa_meter}m)`)
                                        .join(', ')}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-[#4E5968]">
                                {k.bahan}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-[#1B263B]">
                                {k.rak}
                              </td>
                              <td className="px-4 py-3.5 font-bold text-[#1B263B]">
                                {k.sisa_meter} / {k.minimum_meter} m
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${st.bg} ${st.text}`}
                                >
                                  {st.key === 'habis' ? (
                                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : st.key === 'menipis' ? (
                                    <AlertTriangle
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <CheckCircle2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span>{st.label}</span>
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedKainId(k.id)
                                    setSelectedLotId(k.warna_lot?.[0]?.id || '')
                                    setStokSubMode('masuk')
                                    setJumlahMeter('')
                                    setKeterangan('')
                                  }}
                                  className="min-h-[40px] rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-xs font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
                                >
                                  Kain Masuk
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Riwayat Keluar-Masuk (Hanya Owner & Manager, disembunyikan untuk Admin Gudang) */}
                  {canManageMaster && (
                    <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-3">
                      <h2 className="text-base font-bold text-[#1B263B]">
                        Riwayat keluar-masuk
                      </h2>
                      {stokLogs.length === 0 ? (
                        <p className="text-sm text-[#4E5968]">
                          Belum ada catatan pergerakan stok.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[600px] text-left text-xs">
                            <thead className="border-b border-[#E6DFD3] text-[#4E5968]">
                              <tr>
                                <th className="py-2 pr-3">Waktu</th>
                                <th className="py-2 pr-3">Jenis</th>
                                <th className="py-2 pr-3">Kain / Lot</th>
                                <th className="py-2 pr-3">Meter</th>
                                <th className="py-2">Petugas</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E6DFD3]">
                              {stokLogs.slice(0, 10).map((s) => (
                                <tr key={s.id}>
                                  <td className="py-2.5 pr-3 text-[#4E5968]">
                                    {new Date(s.created_at).toLocaleString(
                                      'id-ID',
                                      { dateStyle: 'short', timeStyle: 'short' }
                                    )}
                                  </td>
                                  <td className="py-2.5 pr-3 font-semibold text-[#1B263B]">
                                    {s.jenis}
                                  </td>
                                  <td className="py-2.5 pr-3 text-[#1B263B]">
                                    {s.kain?.nama}{' '}
                                    {s.warna_lot?.kode_lot
                                      ? `/ ${s.warna_lot.kode_lot}`
                                      : ''}
                                  </td>
                                  <td
                                    className={`py-2.5 pr-3 font-bold ${
                                      Number(s.perubahan_meter) >= 0
                                        ? 'text-[#0B6B35]'
                                        : 'text-[#B3261E]'
                                    }`}
                                  >
                                    {Number(s.perubahan_meter) > 0 ? '+' : ''}
                                    {formatMeter(s.perubahan_meter)}
                                  </td>
                                  <td className="py-2.5 text-[#4E5968]">
                                    {s.profiles?.nama || 'Sistem'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  )}
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!selectedKainId || !selectedLotId) {
                      setFeedback({ type: 'error', text: 'Pilih kain dan warna/lot terlebih dahulu.' })
                      return
                    }
                    if (Number(jumlahMeter) < 0 || !Number.isFinite(Number(jumlahMeter)) || jumlahMeter === '') {
                      setFeedback({ type: 'error', text: 'Masukkan jumlah meter yang valid.' })
                      return
                    }
                    if (['keluar', 'koreksi'].includes(stokSubMode) && !keterangan.trim()) {
                      setFeedback({ type: 'error', text: 'Keterangan atau alasan wajib diisi.' })
                      return
                    }
                    setConfirmStockAction(stokSubMode)
                  }}
                  className="max-w-2xl rounded-2xl border border-[#E6DFD3] bg-white p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#1B263B]">
                        {{ masuk: 'Catat Kain Masuk', keluar: 'Catat Kain Keluar', koreksi: 'Koreksi Stok (Stok Opname)', potongan: 'Catat Sisa Potongan Kain' }[stokSubMode]}
                      </h2>
                      <p className="mt-1 text-sm text-[#4E5968]">Semua perubahan stok akan dicatat dalam riwayat.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setStokSubMode('daftar'); setJumlahMeter(''); setKeterangan('') }}
                      className="shrink-0 text-sm font-semibold text-[#B85D3B] hover:underline"
                    >
                      Kembali
                    </button>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#1B263B]">Pilih Kain</label>
                    <select
                      value={selectedKainId}
                      onChange={(e) => {
                        const id = e.target.value
                        setSelectedKainId(id)
                        const obj = kainList.find((k) => k.id === id)
                        setSelectedLotId(obj?.warna_lot?.[0]?.id || '')
                      }}
                      required
                      className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
                    >
                      <option value="">-- Pilih Kain --</option>
                      {kainList.map((k) => <option key={k.id} value={k.id}>{k.kode} — {k.nama} (Sisa: {formatMeter(k.sisa_meter)})</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#1B263B]">Pilih Warna &amp; Lot</label>
                    <select
                      value={selectedLotId}
                      onChange={(e) => setSelectedLotId(e.target.value)}
                      required
                      className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
                    >
                      <option value="">-- Pilih Warna/Lot --</option>
                      {(selectedKainObj?.warna_lot || []).map((w) => <option key={w.id} value={w.id}>{w.nama_warna} — Lot {w.kode_lot} (Sisa: {formatMeter(w.sisa_meter)})</option>)}
                    </select>
                  </div>

                  {stokSubMode === 'masuk' && !isAdminGudang && (
                    <div>
                      <label className="block text-sm font-semibold text-[#1B263B]">Pemasok (opsional)</label>
                      <select value={selectedPemasokId} onChange={(e) => setSelectedPemasokId(e.target.value)} className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base">
                        <option value="">-- Pilih Pemasok --</option>
                        {pemasokList.map((p) => <option key={p.id} value={p.id}>{p.nama} ({p.kota})</option>)}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold text-[#1B263B]">
                      {stokSubMode === 'koreksi' ? 'Sisa Meter Aktual Hasil Hitung (m)' : stokSubMode === 'potongan' ? 'Panjang Sisa Potongan (m)' : 'Jumlah Meter'}
                    </label>
                    <input type="number" step="0.01" min={stokSubMode === 'koreksi' ? '0' : '0.01'} required value={jumlahMeter} onChange={(e) => setJumlahMeter(e.target.value)} placeholder="Contoh: 25" className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base" />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#1B263B]">
                      {stokSubMode === 'keluar' ? 'Alasan Kain Keluar (wajib)' : stokSubMode === 'koreksi' ? 'Alasan Koreksi (wajib)' : stokSubMode === 'potongan' ? 'Keterangan Sisa Potongan' : 'Keterangan (opsional)'}
                    </label>
                    <input type="text" required={['keluar', 'koreksi'].includes(stokSubMode)} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder={stokSubMode === 'keluar' ? 'Misal: Kain cacat / sampel display' : stokSubMode === 'koreksi' ? 'Misal: Hasil stok opname rak A1' : stokSubMode === 'potongan' ? 'Misal: Potongan untuk obral' : 'Misal: Pembelian kain dari pemasok'} className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base" />
                  </div>

                  <button type="submit" className="min-h-[52px] w-full rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white hover:bg-[#263552]">
                    {stokSubMode === 'masuk' ? 'Simpan Kain Masuk' : stokSubMode === 'keluar' ? 'Simpan Kain Keluar' : stokSubMode === 'koreksi' ? 'Simpan Koreksi Stok' : 'Simpan Sisa Potongan'}
                  </button>
                </form>
              )}
            </div>
          )}

          {notificationOpen && <div className="fixed right-4 top-20 z-[60] w-[min(92vw,440px)] overflow-hidden rounded-2xl border border-[#E6DFE4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEE8EE] p-4"><div><h2 className="font-bold text-[#1B263B]">Notifikasi toko</h2><p className="text-xs text-[#64748B]">{notificationCount} belum dibaca</p></div><button onClick={()=>setNotificationOpen(false)} className="rounded-lg p-2 hover:bg-[#F6F3F6]"><X className="h-4 w-4"/></button></div>
            <div className="max-h-[65vh] overflow-y-auto p-2">{notifications.length===0?<p className="p-6 text-center text-sm text-[#64748B]">Belum ada notifikasi operasional.</p>:notifications.map((n)=><button key={n.key} onClick={async()=>{setSelectedNotification(n);if(!n.read){setNotifications((prev)=>prev.map((x)=>x.key===n.key?{...x,read:true}:x));try{await markOperationalNotificationRead(user.id,n.key)}catch{ /* status baca tidak boleh memblokir Beranda */ }}}} className={`flex w-full gap-3 rounded-xl p-3 text-left hover:bg-[#FAF7F2] ${n.read?'opacity-65':'bg-[#FBF7FB]'}`}><span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.read?'bg-[#CBD5E1]':'bg-[#7A2D70]'}`}/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#1B263B]">{n.title}</span><span className="mt-1 block line-clamp-2 text-xs text-[#64748B]">{n.detail}</span><span className="mt-1 block text-[10px] font-semibold uppercase text-[#7A2D70]">{n.read?'Sudah dibaca':'Belum dibaca'} · {n.priority==='tinggi'?'Prioritas tinggi':'Perhatian'}</span></span></button>)}</div>
          </div>}
          {selectedNotification && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-[#7A2D70]">Detail notifikasi</p><h2 className="mt-1 text-lg font-bold text-[#1B263B]">{selectedNotification.title}</h2></div><button onClick={()=>setSelectedNotification(null)} className="rounded-lg p-2 hover:bg-[#F6F3F6]"><X className="h-4 w-4"/></button></div><p className="mt-3 text-sm leading-relaxed text-[#4E5968]">{selectedNotification.detail}</p><div className="mt-5 flex justify-end gap-2"><button onClick={()=>setSelectedNotification(null)} className="rounded-xl border border-[#E6DFE4] px-4 py-2 text-sm">Tutup</button><button onClick={()=>{onNavigate(selectedNotification.route);setNotificationOpen(false);setSelectedNotification(null)}} className="rounded-xl bg-[#7A2D70] px-4 py-2 text-sm font-semibold text-white">Lihat terkait</button></div></div></div>}

          {/* KAIN LAKU & LAPORAN */}
          {activeRoute === 'kain-laku' && <LaporanPanel defaultTab="kain-laku" />}
          {activeRoute === 'laporan' && <LaporanPanel defaultTab="harian" />}

          {/* PEMASOK */}
          {activeRoute === 'pemasok' && <PemasokPanel />}

          {/* PELANGGAN */}
          {activeRoute === 'pelanggan' && <PelangganPanel />}

          {/* PENGGUNA */}
          {activeRoute === 'pengguna' && <PenggunaPanel actor={user} />}

          {/* LOG AKTIVITAS */}
          {activeRoute === 'log' && (
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 space-y-4">
              <h2 className="text-lg font-bold text-[#1B263B]">Log Aktivitas</h2>
              {loading ? (
                <div className="h-24 animate-pulse rounded-xl bg-[#FAF7F2]" />
              ) : logs.length === 0 ? (
                <p className="text-base text-[#4E5968]">
                  Belum ada catatan aktivitas.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {logs.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5 text-sm"
                    >
                      <p className="font-bold text-[#1B263B]">
                        {({
                          login: 'Masuk ke aplikasi',
                          logout: 'Keluar dari aplikasi',
                          tutup_shift: 'Menutup shift kasir',
                          tambah_karyawan: 'Menambahkan pengguna',
                          reset_kata_sandi: 'Mengatur ulang kata sandi',
                          aktifkan_karyawan: 'Mengaktifkan pengguna',
                          nonaktifkan_karyawan: 'Menonaktifkan pengguna',
                          aktifkan_kain: 'Mengaktifkan data kain',
                          nonaktifkan_kain: 'Menonaktifkan data kain',
                          kain_masuk: 'Mencatat kain masuk',
                          kain_keluar: 'Mencatat kain keluar',
                        })[l.aksi] || l.aksi.replaceAll('_', ' ')} — {l.profiles?.nama || l.detail?.nama_pengguna || 'Pengguna'}
                      </p>
                      <p className="text-[#4E5968]">
                        {new Date(l.created_at).toLocaleString('id-ID', {
                          day: '2-digit', month: 'long', year: 'numeric',
                          hour: '2-digit', minute: '2-digit', second: '2-digit',
                        })}
                      </p>
                      {l.aksi === 'tutup_shift' && (
                        <p className="mt-1 text-xs text-[#64748B]">
                          Tunai: Rp {Number(l.detail?.total_tunai || 0).toLocaleString('id-ID')} · QRIS: Rp {Number(l.detail?.total_qris || 0).toLocaleString('id-ID')} · Selisih kas: Rp {Number(l.detail?.selisih_kas || 0).toLocaleString('id-ID')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PENGATURAN TOKO (KHUSUS OWNER) */}
          {activeRoute === 'pengaturan' && isOwner && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#1B263B]">Pengaturan</h1>
                  <p className="mt-1 text-sm text-[#64748B]">Sesuaikan identitas toko, satuan kain, pembayaran, dan format struk.</p>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setFeedback({ type: '', text: '' })
                    try {
                      // Simpan seluruh draft, termasuk kunci baru yang belum ada di tabel.
                      for (const [kunci, nilai] of Object.entries(settingsDraft)) {
                        await simpanPengaturan({ kunci, nilai: String(nilai ?? '') })
                      }
                      const rows = await fetchPengaturanList()
                      setPengaturanList(rows)
                      setSettingsDraft(Object.fromEntries(rows.map((row) => [row.kunci, row.nilai])))
                      setFeedback({ type: 'success', text: 'Pengaturan toko berhasil disimpan.' })
                    } catch (err) {
                      setFeedback({ type: 'error', text: err.message })
                    }
                  }}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#7A2D70] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#64245C] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" /> Simpan Perubahan
                </button>
              </div>

              {(() => {
                const value = (key, fallback = '') => settingsDraft[key] ?? pengaturanList.find((x) => x.kunci === key)?.nilai ?? fallback
                const update = (key, val) => setSettingsDraft((prev) => ({ ...prev, [key]: val }))
                const activeUnits = String(value('satuan_aktif', 'meter,yard,roll')).split(',').filter(Boolean)
                const activeMethods = String(value('metode_bayar_aktif', 'tunai,qris')).split(',').filter(Boolean)
                const setList = (key, list, item, checked) => update(key, (checked ? [...list, item] : list.filter((x) => x !== item)).join(','))
                return <>
                  <div className="grid gap-5 xl:grid-cols-2">
                    <div className="space-y-5">
                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">Identitas toko</h2>
                        <p className="mb-4 mt-1 text-xs text-[#64748B]">Informasi yang digunakan pada aplikasi dan struk penjualan.</p>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="sm:col-span-2"><SettingsField value={value} update={update} label="Nama toko" setting="nama_toko" fallback="Sinar Batik" /></div>
                          <SettingsField value={value} update={update} label="Nomor WhatsApp toko" setting="nomor_wa_toko" placeholder="628xxxxxxxxxx" hint="Gunakan format 62, tanpa tanda + atau spasi." />
                          <SettingsField value={value} update={update} label="Alamat toko" setting="alamat_toko" placeholder="Alamat lengkap toko" />
                          <div className="sm:col-span-2"><SettingsField value={value} update={update} label="URL logo toko (opsional)" setting="logo_url" placeholder="https://..." hint="Gunakan URL gambar yang dapat diakses publik. Upload logo langsung akan ditambahkan setelah storage disiapkan." /></div>
                        </div>
                      </section>

                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">Pajak penjualan</h2>
                        <SettingsToggle label="Terapkan pajak pada transaksi" description="Jika nonaktif, transaksi tidak dikenai pajak." checked={value('pajak_aktif', 'false') === 'true'} onChange={(v) => update('pajak_aktif', String(v))} />
                        <div className="mt-2 max-w-xs"><SettingsField value={value} update={update} label="Tarif pajak (%)" setting="pajak_persen" fallback="0" type="number" /></div>
                      </section>

                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">Metode pembayaran</h2>
                        <p className="mb-3 mt-1 text-xs text-[#64748B]">Metode yang aktif akan tersedia di halaman kasir.</p>
                        {['tunai','qris','transfer','ewallet'].map((method) => (
                          <SettingsToggle key={method} label={{tunai:'Tunai',qris:'QRIS',transfer:'Transfer bank',ewallet:'E-wallet'}[method]} checked={activeMethods.includes(method)} onChange={(v) => setList('metode_bayar_aktif', activeMethods, method, v)} />
                        ))}
                      </section>

                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">Rekening transfer bank</h2>
                        <p className="mb-4 mt-1 text-xs text-[#64748B]">Informasi tujuan transfer yang akan ditampilkan kepada pelanggan.</p>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <SettingsField value={value} update={update} label="Nama bank" setting="transfer_bank_nama" placeholder="Contoh: BCA" />
                          <SettingsField value={value} update={update} label="Nomor rekening" setting="transfer_bank_nomor" placeholder="Nomor rekening resmi" />
                          <div className="sm:col-span-2"><SettingsField value={value} update={update} label="Atas nama" setting="transfer_bank_pemilik" placeholder="Nama pemilik rekening" /></div>
                        </div>
                      </section>
                    </div>

                    <div className="space-y-5">
                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">Satuan kain</h2>
                        <p className="mb-4 mt-1 text-xs text-[#64748B]">Centang satuan yang boleh dipilih saat pembelian dan penjualan.</p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {[
                            ['meter', 'Meter', 'm', 'Satuan panjang utama'],
                            ['yard', 'Yard', 'yd', '1 yd = 0,9144 m'],
                            ['roll', 'Roll', 'roll', 'Mengikuti panjang per roll'],
                          ].map(([key, label, symbol, description]) => {
                            const checked = activeUnits.includes(key)
                            return (
                              <label key={key} className={`group flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${checked ? 'border-[#7A2D70] bg-[#FBF3FA] shadow-sm' : 'border-[#E6DFD3] bg-white hover:border-[#C8B7C5]'}`}>
                                <input type="checkbox" checked={checked} onChange={(e) => setList('satuan_aktif', activeUnits, key, e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#7A2D70]" />
                                <span className="min-w-0">
                                  <span className="flex items-center gap-2 text-sm font-bold text-[#1B263B]">{label}<span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-[#7A2D70]">{symbol}</span></span>
                                  <span className="mt-1 block text-xs leading-relaxed text-[#64748B]">{description}</span>
                                  <span className={`mt-2 block text-[11px] font-semibold ${checked ? 'text-[#7A2D70]' : 'text-[#94A3B8]'}`}>{checked ? 'Aktif digunakan' : 'Tidak ditampilkan di kasir'}</span>
                                </span>
                              </label>
                            )
                          })}
                        </div>
                        <p className="mt-3 text-xs text-[#64748B]">Konversi yard: 1 yd = 0,9144 m. Stok dasar tetap dicatat dalam meter. Panjang setiap roll harus ditentukan pada data kain/lot.</p>
                      </section>

                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">QRIS toko</h2>
                        <p className="mb-4 mt-1 text-xs text-[#64748B]">Untuk tahap ini gunakan QRIS statis resmi toko.</p>
                        <SettingsField value={value} update={update} label="URL gambar QRIS resmi" setting="qris_url" placeholder="https://..." hint="Pastikan gambar berasal dari QRIS merchant resmi toko, bukan gambar contoh." />
                        <p className="mt-3 rounded-xl bg-[#F9EFF7] p-3 text-xs leading-relaxed text-[#64245C]">Pembayaran QRIS harus diperiksa kasir melalui notifikasi atau mutasi masuk sebelum transaksi dinyatakan lunas.</p>
                      </section>

                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">E-wallet</h2>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <SettingsField value={value} update={update} label="Nama layanan" setting="ewallet_nama" placeholder="Contoh: DANA / GoPay" />
                          <SettingsField value={value} update={update} label="Nomor akun" setting="ewallet_nomor" placeholder="Nomor akun toko" />
                          <div className="sm:col-span-2"><SettingsField value={value} update={update} label="Atas nama" setting="ewallet_pemilik" placeholder="Nama pemilik akun" /></div>
                        </div>
                      </section>

                      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-[#1B263B]">Format struk</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="block space-y-1.5"><span className="text-sm font-medium text-[#334155]">Lebar kertas</span><select value={value('lebar_struk','58')} onChange={(e) => update('lebar_struk',e.target.value)} className="min-h-[44px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm"><option value="58">58 mm</option><option value="80">80 mm</option></select></label>
                          <SettingsField value={value} update={update} label="Batas harga grosir (meter)" setting="batas_grosir_meter" fallback="20" type="number" />
                          <div className="sm:col-span-2"><SettingsField value={value} update={update} label="Pesan penutup struk" setting="footer_struk" fallback="Terima kasih!" /></div>
                        </div>
                        <SettingsToggle label="Tampilkan logo pada struk" checked={value('tampil_logo_struk','true') === 'true'} onChange={(v) => update('tampil_logo_struk',String(v))} />
                        <label className="mt-3 block space-y-1.5"><span className="text-sm font-medium text-[#334155]">Aturan pembulatan</span><select value={value('pembulatan','100')} onChange={(e) => update('pembulatan',e.target.value)} className="min-h-[44px] w-full rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm"><option value="1">Tanpa pembulatan</option><option value="100">Ke Rp100 terdekat</option><option value="500">Ke Rp500 terdekat</option><option value="1000">Ke Rp1.000 terdekat</option></select></label>
                      </section>
                    </div>
                  </div>
                  <p className="rounded-xl border border-[#EAD5E8] bg-[#F9EFF7] px-4 py-3 text-xs text-[#64245C]">Perubahan pengaturan disimpan untuk transaksi berikutnya. Pastikan nomor rekening, nomor e-wallet, dan QRIS sudah diverifikasi sebagai milik resmi Sinar Batik.</p>
                </>
              })()}
            </section>
          )}
        </main>

        <footer className="border-t border-[#E6DFD3] bg-white px-6 py-3 text-center text-xs text-[#64748B] print:hidden">
          Sinar Batik &bull; Sistem Point of Sale &amp; Inventori Toko Kain
        </footer>
      </div>

      {/* Modal Tambah / Ubah Kain */}
      {kainModalOpen && (
        <KainFormModal
          kain={editingKain}
          onClose={() => setKainModalOpen(false)}
          onSaved={() => {
            setKainModalOpen(false)
            setFeedback({
              type: 'success',
              text: 'Data kain berhasil disimpan.',
            })
            loadData()
          }}
        />
      )}

      {/* Modal Persetujuan Void / Retur */}
      {voidModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[#1B263B]">
              Keputusan {voidModal.jenis.toUpperCase()} —{' '}
              {voidModal.transaksi?.nomor_transaksi}
            </h3>
            <p className="text-sm text-[#4E5968]">
              Alasan kasir:{' '}
              <span className="font-semibold">{voidModal.alasan}</span>
            </p>

            <label className="flex items-center gap-3 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-3.5 text-sm font-medium text-[#1B263B]">
              <input
                type="checkbox"
                checked={voidReturnStock}
                onChange={(e) => setVoidReturnStock(e.target.checked)}
                className="h-5 w-5"
              />
              <span>
                Kembalikan meter kain ke stok (centang hanya jika kain belum
                terpotong/utuh)
              </span>
            </label>

            <input
              type="text"
              value={voidNote}
              onChange={(e) => setVoidNote(e.target.value)}
              placeholder="Catatan keputusan (opsional)"
              className="min-h-[48px] w-full rounded-xl border border-[#D9D2C5] bg-[#FAF7F2] px-3.5 text-base"
            />

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setVoidModal(null)}
                className="min-h-[48px] rounded-xl border border-[#D9D2C5] bg-white text-sm font-semibold text-[#1B263B]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleProcessVoid('ditolak')}
                className="min-h-[48px] rounded-xl bg-[#B3261E] text-sm font-semibold text-white"
              >
                Tolak
              </button>
              <button
                type="button"
                onClick={() => handleProcessVoid('disetujui')}
                className="min-h-[48px] rounded-xl bg-[#0B6B35] text-sm font-semibold text-white"
              >
                Setujui
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleKainTarget)}
        title={
          toggleKainTarget?.aktif === false
            ? `Aktifkan Kain ${toggleKainTarget?.nama}?`
            : `Nonaktifkan Kain ${toggleKainTarget?.nama}?`
        }
        message={
          toggleKainTarget?.aktif === false
            ? 'Kain akan muncul kembali di layar Kasir.'
            : 'Kain yang dinonaktifkan tidak akan muncul di layar Kasir.'
        }
        confirmLabel="Ya, Lanjutkan"
        danger={toggleKainTarget?.aktif !== false}
        onConfirm={handleToggleKain}
        onCancel={() => setToggleKainTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmStockAction)}
        title="Konfirmasi Perubahan Stok"
        message={`Anda akan menyimpan pencatatan stok (${confirmStockAction}) sebesar ${jumlahMeter} meter. Lanjutkan?`}
        confirmLabel="Ya, Simpan"
        onConfirm={handleConfirmStockSubmit}
        onCancel={() => setConfirmStockAction(null)}
      />

      <ConfirmDialog
        open={confirmLogout}
        title="Keluar dari Akun?"
        message={`Anda akan keluar dari sesi ${user.nama} dan kembali ke layar Masuk.`}
        confirmLabel="Ya, Keluar"
        onConfirm={() => {
          setConfirmLogout(false)
          onLogout()
        }}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  )
}