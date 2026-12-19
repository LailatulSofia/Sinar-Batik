import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  History,
  LogOut,
  RefreshCw,
  Shield,
  Store,
  UploadCloud,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { ROLE_LABELS } from '../lib/roleConfig'
import { hitungHargaItem } from '../lib/format'
import {
  buatTransaksiKasir,
  fetchKatalogKain,
  fetchPelangganAktif,
  fetchPengaturanTokoMap,
  fetchRiwayatHariIni,
  getOfflineQueue,
  syncOfflineQueue,
} from '../lib/kasirService'
import KatalogKain from '../components/kasir/KatalogKain'
import PilihVarianModal from '../components/kasir/PilihVarianModal'
import KeranjangPanel from '../components/kasir/KeranjangPanel'
import PembayaranModal from '../components/kasir/PembayaranModal'
import StrukModal from '../components/kasir/StrukModal'
import RiwayatHariIniModal from '../components/kasir/RiwayatHariIniModal'
import TutupShiftModal from '../components/kasir/TutupShiftModal'
import PesananTertahanModal from '../components/kasir/PesananTertahanModal'
import DaftarTransaksiKasir from '../components/kasir/DaftarTransaksiKasir'

const HELD_ORDERS_KEY = 'sinar_batik_held_orders_v1'

export default function KasirHome({ user, onLogout, onBackToAdmin, embedded = false, activeRoute, onNavigate }) {
  const [kainList, setKainList] = useState([])
  const [loadingKain, setLoadingKain] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [selectedKain, setSelectedKain] = useState(null)
  const [cartItems, setCartItems] = useState([])
  const [namaPelanggan, setNamaPelanggan] = useState('')
  const [teleponPelanggan, setTeleponPelanggan] = useState('')
  const [catatan, setCatatan] = useState('')
  const [diskonNominal, setDiskonNominal] = useState(0)

  const [heldOrders, setHeldOrders] = useState(() => {
    try {
      const raw = localStorage.getItem(HELD_ORDERS_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [showHeldModal, setShowHeldModal] = useState(false)

  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')
  const [activeReceipt, setActiveReceipt] = useState(null)

  const [showRiwayatModal, setShowRiwayatModal] = useState(false)
  const [riwayatList, setRiwayatList] = useState([])
  const [loadingRiwayat, setLoadingRiwayat] = useState(false)

  const [showTutupShift, setShowTutupShift] = useState(false)
  const [storeSettings, setStoreSettings] = useState(null)
  const [pelangganList, setPelangganList] = useState([])
  const [offlineQueueCount, setOfflineQueueCount] = useState(
    () => getOfflineQueue().length
  )
  const [syncMessage, setSyncMessage] = useState('')

  const [browserOffline, setBrowserOffline] = useState(!navigator.onLine)
  const [offlineDemo, setOfflineDemo] = useState(false)
  const isOffline = browserOffline || offlineDemo

  useEffect(() => {
    const onOnline = () => setBrowserOffline(false)
    const onOffline = () => setBrowserOffline(true)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(HELD_ORDERS_KEY, JSON.stringify(heldOrders))
    } catch {
      // Abaikan jika storage penuh
    }
  }, [heldOrders])

  const loadKain = useCallback(async () => {
    setLoadingKain(true)
    setLoadError('')
    try {
      const data = await fetchKatalogKain()
      setKainList(data)
    } catch (err) {
      setLoadError(
        err.message || 'Gagal memuat katalog kain. Periksa koneksi internet Anda.'
      )
    } finally {
      setLoadingKain(false)
    }
  }, [])

  const loadRiwayat = useCallback(async () => {
    setLoadingRiwayat(true)
    try {
      const data = await fetchRiwayatHariIni(user.id)
      setRiwayatList(data)
    } catch (err) {
      setLoadError(err.message || 'Gagal memuat riwayat transaksi hari ini.')
    } finally {
      setLoadingRiwayat(false)
    }
  }, [user.id])

  useEffect(() => {
    loadKain()
    loadRiwayat()
    fetchPengaturanTokoMap().then(setStoreSettings).catch(() => {})
    fetchPelangganAktif().then(setPelangganList).catch(() => {})
  }, [loadKain, loadRiwayat])

  // Mode sidebar kasir: muat ulang riwayat setiap kali halaman Daftar Transaksi / Tutup Shift dibuka
  useEffect(() => {
    if (embedded && (activeRoute === 'kasir-daftar' || activeRoute === 'kasir-tutup')) {
      loadRiwayat()
    }
  }, [embedded, activeRoute, loadRiwayat])

  const handleSyncOffline = useCallback(async () => {
    if (isOffline) return
    const res = await syncOfflineQueue(user)
    setOfflineQueueCount(getOfflineQueue().length)
    if (res.synced > 0) {
      setSyncMessage(
        `${res.synced} transaksi offline berhasil disinkronkan ke Supabase.`
      )
      await Promise.all([loadKain(), loadRiwayat()])
    } else if (res.errors.length > 0) {
      setLoadError(res.errors.join(' | '))
    }
  }, [isOffline, user, loadKain, loadRiwayat])

  const handleAddToCart = (newItem) => {
    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (it) =>
          it.kainId === newItem.kainId &&
          it.warnaLotId === newItem.warnaLotId &&
          it.jenisSatuan !== 'roll' &&
          newItem.jenisSatuan !== 'roll'
      )

      if (existingIdx >= 0) {
        const existing = prev[existingIdx]
        const combinedMeter = Number(
          (Number(existing.jumlahMeter) + Number(newItem.jumlahMeter)).toFixed(2)
        )
        const cappedMeter = Math.min(combinedMeter, existing.maxLotMeter)
        const recalculated = hitungHargaItem({
          kain: existing.kain,
          jumlahMeter: cappedMeter,
          jumlahRoll: 0,
          modeBeli: 'meter',
        })
        const updated = [...prev]
        updated[existingIdx] = {
          ...existing,
          jenisSatuan: recalculated.jenisSatuan,
          jumlahMeter: recalculated.jumlahMeter,
          hargaSatuan: recalculated.hargaSatuan,
          subtotal: recalculated.subtotal,
          isGrosir: recalculated.isGrosir,
        }
        return updated
      }

      return [...prev, newItem]
    })
    setSelectedKain(null)
  }

  const handleUpdateItemMeter = (index, nextMeter) => {
    setCartItems((prev) => {
      const item = prev[index]
      if (!item) return prev
      const safeMeter = Math.min(Math.max(0.5, nextMeter), item.maxLotMeter)
      const recalculated = hitungHargaItem({
        kain: item.kain,
        jumlahMeter: safeMeter,
        jumlahRoll: 0,
        modeBeli: 'meter',
      })
      const updated = [...prev]
      updated[index] = {
        ...item,
        jenisSatuan: recalculated.jenisSatuan,
        jumlahMeter: recalculated.jumlahMeter,
        hargaSatuan: recalculated.hargaSatuan,
        subtotal: recalculated.subtotal,
        isGrosir: recalculated.isGrosir,
      }
      return updated
    })
  }

  const handleRemoveItem = (index) => {
    setCartItems((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleHoldOrder = () => {
    if (cartItems.length === 0) return
    const order = {
      id: `hold-${Date.now()}`,
      savedAt: new Date().toISOString(),
      namaPelanggan,
      teleponPelanggan,
      catatan,
      diskonNominal,
      items: cartItems,
    }
    setHeldOrders((prev) => [order, ...prev])
    setCartItems([])
    setNamaPelanggan('')
    setTeleponPelanggan('')
    setCatatan('')
    setDiskonNominal(0)
  }

  const handleResumeOrder = (order) => {
    setCartItems(order.items)
    setNamaPelanggan(order.namaPelanggan || '')
    setTeleponPelanggan(order.teleponPelanggan || '')
    setCatatan(order.catatan || '')
    setDiskonNominal(order.diskonNominal || 0)
    setHeldOrders((prev) => prev.filter((o) => o.id !== order.id))
    setShowHeldModal(false)
  }

  const normalisasiTelepon = (value) => {
    let digits = String(value || '').replace(/\D/g, '')
    if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
    if (digits.startsWith('8')) digits = `62${digits}`
    return digits
  }

  const handleChangePelanggan = (value) => {
    setNamaPelanggan(value)
    const normalizedName = String(value || '').trim().toLowerCase()
    const existing = pelangganList.find(
      (p) => String(p.nama || '').trim().toLowerCase() === normalizedName
    )
    if (existing) {
      setTeleponPelanggan(existing.telepon || '')
    } else {
      setTeleponPelanggan('')
    }
  }

  const handleChangeTeleponPelanggan = (value) => {
    setTeleponPelanggan(value)
    const normalized = normalisasiTelepon(value)
    if (normalized.length >= 9) {
      const existing = pelangganList.find(
        (p) => normalisasiTelepon(p.telepon) === normalized
      )
      if (existing) setNamaPelanggan(existing.nama)
    }
  }

  const subtotalKotor = cartItems.reduce((acc, i) => acc + Number(i.subtotal), 0)
  const diskonAman = Math.min(
    Math.max(0, Number(diskonNominal) || 0),
    subtotalKotor
  )
  const totalHarga = Math.max(0, subtotalKotor - diskonAman)

  const handleConfirmPayment = async ({ metodeBayar, jumlahBayar, kembalian, buktiPembayaranFile }) => {
    const normalizedName = String(namaPelanggan || '').trim()
    const normalizedPhone = normalisasiTelepon(teleponPelanggan)
    if (!normalizedName) {
      setPayError('Nama pelanggan wajib diisi.')
      return
    }
    if (normalizedPhone.length < 10 || normalizedPhone.length > 15) {
      setPayError('Nomor WhatsApp pelanggan wajib diisi dan harus valid, meskipun struk tidak dikirim lewat WhatsApp.')
      return
    }
    if (metodeBayar !== 'tunai' && !buktiPembayaranFile) {
      setPayError('Bukti pembayaran wajib diunggah untuk QRIS dan Transfer / E-Wallet.')
      return
    }
    if (isOffline && metodeBayar !== 'tunai') {
      setPayError('QRIS dan Transfer / E-Wallet dengan bukti foto memerlukan koneksi internet.')
      return
    }
    setPaying(true)
    setPayError('')
    try {
      const receipt = await buatTransaksiKasir({
        kasir: user,
        namaPelanggan,
        teleponPelanggan: normalizedPhone,
        buktiPembayaranFile,
        subtotalKotor,
        diskonNominal: diskonAman,
        totalHarga,
        metodeBayar,
        jumlahBayar,
        kembalian,
        catatan,
        items: cartItems,
        isOfflineMode: isOffline,
      })

      setShowPaymentModal(false)
      setActiveReceipt(receipt)
      setCartItems([])
      setNamaPelanggan('')
      setTeleponPelanggan('')
      setCatatan('')
      setDiskonNominal(0)
      setOfflineQueueCount(getOfflineQueue().length)
      if (!isOffline) {
        await Promise.all([loadKain(), loadRiwayat()])
      }
    } catch (err) {
      setPayError(
        err.message ||
          'Gagal memproses pembayaran. Periksa kembali stok kain dan koneksi internet Anda.'
      )
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className={embedded ? '' : 'min-h-screen bg-[#FAF7F2]'}>
      {/* Banner Offline */}
      {isOffline && (
        <div
          role="alert"
          className="flex items-center justify-center gap-2 bg-[#B3261E] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Mode Offline Aktif — Transaksi tetap dicatat ke antrean lokal dan
            akan disinkronkan saat kembali online.
          </span>
        </div>
      )}

      {!isOffline && offlineQueueCount > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-[#FFEFD0] px-4 py-2.5 text-sm font-semibold text-[#7A4300]">
          <span>
            Ada {offlineQueueCount} transaksi offline menunggu sinkronisasi.
          </span>
          <button
            type="button"
            onClick={handleSyncOffline}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1B263B] px-3 text-xs font-semibold text-white"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            <span>Sinkronkan Sekarang</span>
          </button>
        </div>
      )}

      <div className={embedded ? 'space-y-4' : 'mx-auto max-w-[1440px] space-y-4 p-4'}>
        {/* Header Kasir */}
        {embedded ? (
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setOfflineDemo((v) => !v)}
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${isOffline ? 'bg-[#FDE4E1] text-[#B3261E]' : 'bg-[#DCF5E5] text-[#0B6B35]'}`}
            >
              {isOffline ? <WifiOff className="h-4 w-4" aria-hidden="true" /> : <Wifi className="h-4 w-4" aria-hidden="true" />}
              <span>{isOffline ? 'Offline (Demo)' : 'Online'}</span>
            </button>
            <button
              type="button"
              onClick={loadKain}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Segarkan Stok</span>
            </button>
          </div>
        ) : (
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DFD3] bg-white px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B263B] text-[#E5C687]">
              <Store className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-[#1B263B]">
                  Selamat datang, {user.nama}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] px-2.5 py-0.5 text-sm font-semibold text-[#1B263B]">
                  <Shield className="h-3.5 w-3.5 text-[#B85D3B]" aria-hidden="true" />
                  <span>{ROLE_LABELS[user.peran] || user.peran}</span>
                </span>
              </div>
              <p className="text-sm text-[#4E5968]">
                {storeSettings?.nama_toko || 'Sinar Batik'} — Kasir
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onBackToAdmin && (
              <button
                type="button"
                onClick={onBackToAdmin}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Beranda</span>
              </button>
            )}
            {/* Toggle Demo Offline */}
            <button
              type="button"
              onClick={() => setOfflineDemo((v) => !v)}
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${
                isOffline
                  ? 'bg-[#FDE4E1] text-[#B3261E]'
                  : 'bg-[#DCF5E5] text-[#0B6B35]'
              }`}
            >
              {isOffline ? (
                <WifiOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Wifi className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isOffline ? 'Offline (Demo)' : 'Online'}</span>
            </button>

            <button
              type="button"
              onClick={loadKain}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-3.5 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Segarkan Stok</span>
            </button>

            <button
              type="button"
              onClick={() => {
                loadRiwayat()
                setShowRiwayatModal(true)
              }}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-semibold text-[#1B263B] hover:bg-[#FAF7F2]"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              <span>Riwayat Hari Ini ({riwayatList.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                loadRiwayat()
                setShowTutupShift(true)
              }}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#B85D3B] bg-[#FFF8F5] px-4 text-sm font-semibold text-[#B85D3B] hover:bg-[#FCEEE8]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Tutup Shift</span>
            </button>
          </div>
        </header>
        )}

        {syncMessage && (
          <div className="flex items-center gap-2 rounded-xl bg-[#DCF5E5] p-3.5 text-sm font-medium text-[#0B6B35]">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{syncMessage}</span>
          </div>
        )}

        {loadError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-[#F3B8B2] bg-[#FDE4E1] p-4 text-sm font-medium text-[#B3261E]"
          >
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Tata Letak Tablet Landscape: Katalog Kiri + Keranjang Kanan */}
        <div className={`grid gap-4 lg:grid-cols-12 ${embedded && activeRoute === 'kasir-daftar' ? 'hidden' : ''}`}>
          <div className="lg:col-span-7 xl:col-span-8">
            <KatalogKain
              kainList={kainList}
              loading={loadingKain}
              onSelectKain={setSelectedKain}
            />
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <KeranjangPanel
              items={cartItems}
              pelangganList={pelangganList}
              namaPelanggan={namaPelanggan}
              onChangePelanggan={handleChangePelanggan}
              teleponPelanggan={teleponPelanggan}
              onChangeTeleponPelanggan={handleChangeTeleponPelanggan}
              catatan={catatan}
              onChangeCatatan={setCatatan}
              diskonNominal={diskonNominal}
              onChangeDiskon={setDiskonNominal}
              onUpdateItemMeter={handleUpdateItemMeter}
              onRemoveItem={handleRemoveItem}
              onHoldOrder={handleHoldOrder}
              heldOrdersCount={heldOrders.length}
              onOpenHeldOrders={() => setShowHeldModal(true)}
              onOpenPayment={() => {
                setPayError('')
                setShowPaymentModal(true)
              }}
            />
          </div>
        </div>

        {embedded && activeRoute === 'kasir-daftar' && (
          <DaftarTransaksiKasir
            transactions={riwayatList}
            loading={loadingRiwayat}
            onRefresh={loadRiwayat}
            onPrintReceipt={(trx) => setActiveReceipt({ ...trx, kasir_nama: user.nama })}
          />
        )}
      </div>

      {/* Modal Pilih Warna, Lot, & Input Meter */}
      {selectedKain && (
        <PilihVarianModal
          kain={selectedKain}
          cartItems={cartItems}
          onClose={() => setSelectedKain(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Modal Pembayaran */}
      {showPaymentModal && (
        <PembayaranModal
          totalHarga={totalHarga}
          submitting={paying}
          errorMsg={payError}
          onClose={() => setShowPaymentModal(false)}
          onConfirmPay={handleConfirmPayment}
        />
      )}

      {/* Modal Sukses & Struk 58mm */}
      {activeReceipt && (
        <StrukModal
          receipt={activeReceipt}
          storeSettings={storeSettings}
          onNewOrder={() => setActiveReceipt(null)}
        />
      )}

      {/* Modal Pesanan Tertahan */}
      {showHeldModal && (
        <PesananTertahanModal
          heldOrders={heldOrders}
          onClose={() => setShowHeldModal(false)}
          onResume={handleResumeOrder}
          onDelete={(id) =>
            setHeldOrders((prev) => prev.filter((o) => o.id !== id))
          }
        />
      )}

      {/* Modal Riwayat Hari Ini + Ajukan Void/Retur */}
      {showRiwayatModal && (
        <RiwayatHariIniModal
          transactions={riwayatList}
          loading={loadingRiwayat}
          onClose={() => setShowRiwayatModal(false)}
          onRefresh={loadRiwayat}
          onPrintReceipt={(trx) => {
            setShowRiwayatModal(false)
            setActiveReceipt({ ...trx, kasir_nama: user.nama })
          }}
        />
      )}

      {/* Modal Tutup Shift */}
      {(showTutupShift || (embedded && activeRoute === 'kasir-tutup')) && (
        <TutupShiftModal
          user={user}
          transactions={riwayatList}
          onClose={() => (embedded ? onNavigate('kasir-transaksi') : setShowTutupShift(false))}
          onLogout={onLogout}
        />
      )}
    </div>
  )
}