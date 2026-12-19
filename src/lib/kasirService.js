import { supabase, isSupabaseConfigured } from './supabaseClient'

const LOCAL_KAIN_KEY = 'sinar_batik_local_kain_v1'
const LOCAL_TRX_KEY = 'sinar_batik_local_trx_v1'
const LOCAL_SHIFT_KEY = 'sinar_batik_local_shift_v1'
const OFFLINE_QUEUE_KEY = 'sinar_batik_offline_queue_v1'

const INITIAL_LOCAL_KAIN = [
  {
    id: 'kain-ktn-001',
    kode: 'KTN-001',
    nama: 'Katun Jepang Motif Bunga',
    bahan: 'Katun',
    lebar_cm: 150,
    gramasi: '130 gsm',
    harga_eceran: 45000,
    harga_grosir: 41000,
    grosir_min_meter: 20,
    harga_roll: 2050000,
    isi_roll_meter: 50,
    sisa_meter: 120,
    minimum_meter: 40,
    rak: 'A1',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: true,
    warna_lot: [
      { id: 'wl-1', nama_warna: 'Merah Muda', hex_warna: '#E8A0A8', kode_lot: 'A12', sisa_meter: 42 },
      { id: 'wl-2', nama_warna: 'Biru Langit', hex_warna: '#9DBFDF', kode_lot: 'A12', sisa_meter: 18 },
      { id: 'wl-3', nama_warna: 'Krem', hex_warna: '#EFE3C8', kode_lot: 'B07', sisa_meter: 60 },
    ],
  },
  {
    id: 'kain-ryn-001',
    kode: 'RYN-001',
    nama: 'Rayon Twill Polos',
    bahan: 'Rayon',
    lebar_cm: 140,
    gramasi: '140 gsm',
    harga_eceran: 38000,
    harga_grosir: 34000,
    grosir_min_meter: 20,
    harga_roll: 1700000,
    isi_roll_meter: 50,
    sisa_meter: 87,
    minimum_meter: 30,
    rak: 'A3',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: false,
    warna_lot: [
      { id: 'wl-4', nama_warna: 'Hijau Sage', hex_warna: '#A9B79A', kode_lot: 'R03', sisa_meter: 75 },
      { id: 'wl-5', nama_warna: 'Terakota', hex_warna: '#C4684A', kode_lot: 'R03', sisa_meter: 12 },
    ],
  },
  {
    id: 'kain-stn-001',
    kode: 'STN-001',
    nama: 'Satin Velvet',
    bahan: 'Satin',
    lebar_cm: 150,
    gramasi: '160 gsm',
    harga_eceran: 78000,
    harga_grosir: 72000,
    grosir_min_meter: 20,
    harga_roll: 2160000,
    isi_roll_meter: 30,
    sisa_meter: 14,
    minimum_meter: 25,
    rak: 'B2',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 112,
    terlaris: false,
    warna_lot: [
      { id: 'wl-6', nama_warna: 'Maroon', hex_warna: '#6E1F2E', kode_lot: 'V05', sisa_meter: 8 },
      { id: 'wl-7', nama_warna: 'Hitam', hex_warna: '#2B2B2B', kode_lot: 'V05', sisa_meter: 6 },
    ],
  },
  {
    id: 'kain-drl-001',
    kode: 'DRL-001',
    nama: 'Drill Hitam',
    bahan: 'Drill',
    lebar_cm: 150,
    gramasi: '220 gsm',
    harga_eceran: 32000,
    harga_grosir: 29000,
    grosir_min_meter: 20,
    harga_roll: 1740000,
    isi_roll_meter: 60,
    sisa_meter: 96,
    minimum_meter: 50,
    rak: 'C1',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: true,
    warna_lot: [
      { id: 'wl-8', nama_warna: 'Hitam', hex_warna: '#1F1F1F', kode_lot: 'D01', sisa_meter: 96 },
    ],
  },
  {
    id: 'kain-dnm-001',
    kode: 'DNM-001',
    nama: 'Denim 10 oz',
    bahan: 'Denim',
    lebar_cm: 150,
    gramasi: '10 oz',
    harga_eceran: 52000,
    harga_grosir: 47000,
    grosir_min_meter: 20,
    harga_roll: 1410000,
    isi_roll_meter: 30,
    sisa_meter: 0,
    minimum_meter: 30,
    rak: 'C3',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: false,
    warna_lot: [
      { id: 'wl-9', nama_warna: 'Indigo Denim', hex_warna: '#2B3E5A', kode_lot: 'M01', sisa_meter: 0 },
    ],
  },
  {
    id: 'kain-lnn-001',
    kode: 'LNN-001',
    nama: 'Linen Natural',
    bahan: 'Linen',
    lebar_cm: 145,
    gramasi: '170 gsm',
    harga_eceran: 65000,
    harga_grosir: 60000,
    grosir_min_meter: 20,
    harga_roll: 2400000,
    isi_roll_meter: 40,
    sisa_meter: 38,
    minimum_meter: 20,
    rak: 'B1',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: false,
    warna_lot: [
      { id: 'wl-10', nama_warna: 'Natural', hex_warna: '#D8CFC2', kode_lot: 'L01', sisa_meter: 38 },
    ],
  },
  {
    id: 'kain-btk-001',
    kode: 'BTK-001',
    nama: 'Batik Cap Pekalongan',
    bahan: 'Batik',
    lebar_cm: 115,
    gramasi: '125 gsm',
    harga_eceran: 55000,
    harga_grosir: 50000,
    grosir_min_meter: 20,
    harga_roll: 1250000,
    isi_roll_meter: 25,
    sisa_meter: 75,
    minimum_meter: 20,
    rak: 'D1',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: true,
    warna_lot: [
      { id: 'wl-11', nama_warna: 'Soga', hex_warna: '#7A4B2A', kode_lot: 'P21', sisa_meter: 50 },
      { id: 'wl-12', nama_warna: 'Indigo', hex_warna: '#2E3F6F', kode_lot: 'P22', sisa_meter: 25 },
    ],
  },
  {
    id: 'kain-ktn-003',
    kode: 'KTN-003',
    nama: 'Katun Poplin Putih',
    bahan: 'Katun',
    lebar_cm: 150,
    gramasi: '120 gsm',
    harga_eceran: 30000,
    harga_grosir: 27000,
    grosir_min_meter: 20,
    harga_roll: 2160000,
    isi_roll_meter: 80,
    sisa_meter: 18,
    minimum_meter: 50,
    rak: 'A2',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: false,
    warna_lot: [
      { id: 'wl-13', nama_warna: 'Putih', hex_warna: '#FFFFFF', kode_lot: 'P01', sisa_meter: 18 },
    ],
  },
  {
    id: 'kain-srg-001',
    kode: 'SRG-001',
    nama: 'Seragam Sekolah Putih',
    bahan: 'Seragam',
    lebar_cm: 150,
    gramasi: '180 gsm',
    harga_eceran: 28000,
    harga_grosir: 25000,
    grosir_min_meter: 20,
    harga_roll: 1500000,
    isi_roll_meter: 60,
    sisa_meter: 240,
    minimum_meter: 80,
    rak: 'E1',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 0,
    terlaris: false,
    warna_lot: [
      { id: 'wl-14', nama_warna: 'Putih', hex_warna: '#F8FAFC', kode_lot: 'S01', sisa_meter: 240 },
    ],
  },
  {
    id: 'kain-lny-001',
    kode: 'LNY-001',
    nama: 'Brokat Prancis Putih Gading',
    bahan: 'Lainnya',
    lebar_cm: 120,
    gramasi: '150 gsm',
    harga_eceran: 75000,
    harga_grosir: 70000,
    grosir_min_meter: 20,
    harga_roll: 1400000,
    isi_roll_meter: 20,
    sisa_meter: 28,
    minimum_meter: 15,
    rak: 'F1',
    foto_url: null,
    aktif: true,
    hari_tidak_laku: 95,
    terlaris: false,
    warna_lot: [
      { id: 'wl-15', nama_warna: 'Putih Gading', hex_warna: '#F5EFE6', kode_lot: 'B01', sisa_meter: 28 },
    ],
  },
]

function getLocalKain() {
  try {
    const raw = localStorage.getItem(LOCAL_KAIN_KEY)
    if (raw) return JSON.parse(raw)
    localStorage.setItem(LOCAL_KAIN_KEY, JSON.stringify(INITIAL_LOCAL_KAIN))
    return INITIAL_LOCAL_KAIN
  } catch {
    return INITIAL_LOCAL_KAIN
  }
}

function saveLocalKain(list) {
  try {
    localStorage.setItem(LOCAL_KAIN_KEY, JSON.stringify(list))
  } catch {
    // Abaikan jika storage penuh
  }
}

function getLocalTrx() {
  try {
    const raw = localStorage.getItem(LOCAL_TRX_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveLocalTrx(list) {
  try {
    localStorage.setItem(LOCAL_TRX_KEY, JSON.stringify(list))
  } catch {
    // Abaikan jika storage penuh
  }
}

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveOfflineQueue(list) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list))
  } catch {
    // Abaikan
  }
}

export async function fetchPengaturanTokoMap() {
  const defaults = {
    nama_toko: 'Sinar Batik',
    batas_grosir_meter: '20',
    pajak_persen: '0',
    footer_struk: 'Terima kasih telah berbelanja di Sinar Batik.',
    metode_bayar_aktif: 'tunai,qris,transfer',
  }

  if (!isSupabaseConfigured) return defaults

  const { data, error } = await supabase.from('pengaturan').select('kunci, nilai')
  if (error || !data) return defaults

  const map = { ...defaults }
  data.forEach((row) => {
    map[row.kunci] = row.nilai
  })
  return map
}

export async function fetchPelangganAktif() {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('pelanggan')
    .select('id, nama, telepon, tipe')
    .eq('aktif', true)
    .order('nama', { ascending: true })
  if (error) return []
  return data || []
}

export async function fetchKatalogKain(includeInactive = false) {
  if (!isSupabaseConfigured) {
    const all = getLocalKain()
    return includeInactive ? all : all.filter((k) => k.aktif !== false)
  }

  let query = supabase
    .from('kain')
    .select(
      `
      id, kode, nama, bahan, lebar_cm, gramasi, harga_eceran, harga_grosir,
      grosir_min_meter, harga_roll, isi_roll_meter, sisa_meter,
      minimum_meter, rak, foto_url, aktif, hari_tidak_laku, terlaris,
      warna_lot (id, nama_warna, hex_warna, kode_lot, sisa_meter)
    `
    )
    .order('terlaris', { ascending: false })
    .order('nama', { ascending: true })

  if (!includeInactive) {
    query = query.eq('aktif', true)
  }

  const { data, error } = await query

  if (error && error.code === '42703') {
    const fallback = await supabase
      .from('kain')
      .select(
        `
        id, kode, nama, bahan, lebar_cm, harga_eceran, harga_grosir,
        grosir_min_meter, harga_roll, isi_roll_meter, sisa_meter,
        minimum_meter, rak, hari_tidak_laku, terlaris,
        warna_lot (id, nama_warna, hex_warna, kode_lot, sisa_meter)
      `
      )
      .order('terlaris', { ascending: false })
      .order('nama', { ascending: true })
    if (fallback.error) {
      throw new Error(`Gagal memuat daftar kain dari Supabase: ${fallback.error.message}`)
    }
    return fallback.data || []
  }

  if (error) {
    if (buktiPembayaranPath) {
      await supabase.storage.from('bukti-pembayaran').remove([buktiPembayaranPath]).catch(() => {})
    }
    throw new Error(
      `Gagal memuat daftar kain dari Supabase: ${error.message}`
    )
  }

  return data || []
}

function normalisasiNomorTelepon(value) {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
  if (digits.startsWith('8')) digits = `62${digits}`
  return digits
}

async function simpanPelangganDenganNomor(namaPelanggan, teleponPelanggan) {
  if (!isSupabaseConfigured || !teleponPelanggan) return null
  const normalized = normalisasiNomorTelepon(teleponPelanggan)
  const { data, error } = await supabase
    .from('pelanggan')
    .select('id,nama,telepon')
    .eq('aktif', true)
  if (error) throw new Error(`Gagal memeriksa data pelanggan: ${error.message}`)
  const existing = (data || []).find(
    (row) => normalisasiNomorTelepon(row.telepon) === normalized
  )
  if (existing) return existing

  const { data: inserted, error: insertError } = await supabase
    .from('pelanggan')
    .insert({
      nama: String(namaPelanggan || '').trim() || 'Pelanggan',
      telepon: normalized,
      tipe: 'umum',
      aktif: true,
    })
    .select('id,nama,telepon')
    .single()
  if (insertError) throw new Error(`Gagal menyimpan pelanggan: ${insertError.message}`)
  return inserted
}

async function uploadBuktiPembayaran(file, kasirId) {
  if (!file) return null
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Bukti pembayaran harus berupa JPG, PNG, atau WEBP.')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran bukti pembayaran maksimal 5 MB.')
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${kasirId}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('bukti-pembayaran').upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) throw new Error(`Gagal mengunggah bukti pembayaran: ${error.message}`)
  return path
}

export async function buatTransaksiKasir({
  kasir,
  namaPelanggan,
  teleponPelanggan,
  buktiPembayaranFile,
  subtotalKotor,
  diskonNominal,
  totalHarga,
  metodeBayar,
  jumlahBayar,
  kembalian,
  catatan,
  items,
  isOfflineMode = false,
}) {
  if (isOfflineMode) {
    const now = new Date()
    const offlineReceipt = {
      id: `offline-${Date.now()}`,
      nomor_transaksi: `OFF-${now.toISOString().slice(11, 19).replace(/:/g, '')}`,
      kasir_id: kasir.id,
      kasir_nama: kasir.nama,
      nama_pelanggan: namaPelanggan || null,
      telepon_pelanggan: teleponPelanggan || null,
      subtotal_kotor: subtotalKotor,
      diskon_nominal: diskonNominal,
      total_harga: totalHarga,
      metode_bayar: metodeBayar,
      jumlah_bayar: jumlahBayar,
      kembalian,
      catatan: catatan || null,
      created_at: now.toISOString(),
      offlinePending: true,
      items,
      payload: {
        namaPelanggan,
        teleponPelanggan,
        subtotalKotor,
        diskonNominal,
        totalHarga,
        metodeBayar,
        jumlahBayar,
        kembalian,
        catatan,
        items,
      },
    }
    const queue = getOfflineQueue()
    saveOfflineQueue([offlineReceipt, ...queue])
    return offlineReceipt
  }

  if (!isSupabaseConfigured) {
    const kainList = getLocalKain()

    for (const item of items) {
      const kain = kainList.find((k) => k.id === item.kainId)
      if (!kain) throw new Error(`Kain ${item.namaKain} tidak ditemukan.`)

      const lot = kain.warna_lot.find((w) => w.id === item.warnaLotId)
      if (lot && Number(lot.sisa_meter) < Number(item.jumlahMeter)) {
        throw new Error(
          `Stok ${kain.nama} (${lot.nama_warna} / Lot ${lot.kode_lot}) tidak mencukupi. Sisa Meter: ${lot.sisa_meter} m, diminta: ${item.jumlahMeter} m.`
        )
      }
      if (Number(kain.sisa_meter) < Number(item.jumlahMeter)) {
        throw new Error(
          `Stok ${kain.nama} tidak mencukupi. Sisa Meter: ${kain.sisa_meter} m, diminta: ${item.jumlahMeter} m.`
        )
      }
    }

    const updatedKain = kainList.map((kain) => {
      const matchingItems = items.filter((i) => i.kainId === kain.id)
      if (matchingItems.length === 0) return kain

      let totalDeduct = 0
      const updatedLots = kain.warna_lot.map((lot) => {
        const lotDeduct = matchingItems
          .filter((i) => i.warnaLotId === lot.id)
          .reduce((acc, i) => acc + Number(i.jumlahMeter), 0)
        totalDeduct += lotDeduct
        return {
          ...lot,
          sisa_meter: Number((Number(lot.sisa_meter) - lotDeduct).toFixed(2)),
        }
      })

      return {
        ...kain,
        sisa_meter: Number((Number(kain.sisa_meter) - totalDeduct).toFixed(2)),
        warna_lot: updatedLots,
      }
    })
    saveLocalKain(updatedKain)

    const now = new Date()
    const nomor = `SB-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`

    const newTrx = {
      id: `trx-${Date.now()}`,
      nomor_transaksi: nomor,
      kasir_id: kasir.id,
      kasir_nama: kasir.nama,
      nama_pelanggan: namaPelanggan || null,
      telepon_pelanggan: teleponPelanggan || null,
      subtotal_kotor: subtotalKotor,
      diskon_nominal: diskonNominal,
      total_harga: totalHarga,
      metode_bayar: metodeBayar,
      jumlah_bayar: jumlahBayar,
      kembalian,
      status: 'selesai',
      catatan: catatan || null,
      created_at: now.toISOString(),
      transaksi_item: items.map((i, idx) => ({
        id: `item-${Date.now()}-${idx}`,
        kain_id: i.kainId,
        warna_lot_id: i.warnaLotId,
        jenis_satuan: i.jenisSatuan,
        jumlah_meter: i.jumlahMeter,
        jumlah_roll: i.jumlahRoll,
        harga_satuan: i.hargaSatuan,
        subtotal: i.subtotal,
        kain: { nama: i.namaKain, kode: i.kodeKain },
        warna_lot: { nama_warna: i.namaWarna, kode_lot: i.kodeLot },
      })),
      permintaan_void: [],
    }

    const trxList = getLocalTrx()
    saveLocalTrx([newTrx, ...trxList])
    catatAktivitasKasirLokal(kasir.id, 'buat_transaksi', 'transaksi', newTrx.id, {
      nomor_transaksi: newTrx.nomor_transaksi,
      total_harga: newTrx.total_harga,
      metode_bayar: newTrx.metode_bayar,
    }, kasir)
    return newTrx
  }

  await simpanPelangganDenganNomor(namaPelanggan, teleponPelanggan)

  let buktiPembayaranPath = null
  if (metodeBayar !== 'tunai') {
    buktiPembayaranPath = await uploadBuktiPembayaran(buktiPembayaranFile, kasir.id)
  }

  const rpcItems = items.map((i) => ({
    kain_id: i.kainId,
    warna_lot_id: i.warnaLotId || null,
    jenis_satuan: i.jenisSatuan,
    jumlah_meter: i.jumlahMeter,
    jumlah_roll: i.jumlahRoll || 0,
    harga_satuan: i.hargaSatuan,
    subtotal: i.subtotal,
  }))

  const { data, error } = await supabase.rpc('buat_transaksi_kasir', {
    p_nama_pelanggan: namaPelanggan || '',
    p_telepon_pelanggan: normalisasiNomorTelepon(teleponPelanggan),
    p_subtotal_kotor: Math.round(subtotalKotor),
    p_diskon_nominal: Math.round(diskonNominal),
    p_total_harga: Math.round(totalHarga),
    p_metode_bayar: metodeBayar,
    p_jumlah_bayar: Math.round(jumlahBayar),
    p_kembalian: Math.round(kembalian),
    p_catatan: catatan || '',
    p_bukti_pembayaran_path: buktiPembayaranPath,
    p_items: rpcItems,
  })

  if (error) {
    if (buktiPembayaranPath) {
      await supabase.storage.from('bukti-pembayaran').remove([buktiPembayaranPath]).catch(() => {})
    }
    throw new Error(
      error.message ||
        'Gagal menyimpan transaksi. Periksa sisa stok atau koneksi internet Anda.'
    )
  }

  const created = Array.isArray(data) ? data[0] : data
  return {
    id: created.id,
    nomor_transaksi: created.nomor_transaksi,
    created_at: created.created_at,
    kasir_nama: kasir.nama,
    nama_pelanggan: namaPelanggan || null,
    telepon_pelanggan: teleponPelanggan || null,
    bukti_pembayaran_path: buktiPembayaranPath,
    subtotal_kotor: subtotalKotor,
    diskon_nominal: diskonNominal,
    total_harga: totalHarga,
    metode_bayar: metodeBayar,
    jumlah_bayar: jumlahBayar,
    kembalian,
    catatan: catatan || null,
    items,
  }
}

export async function syncOfflineQueue(kasir) {
  const queue = getOfflineQueue()
  if (queue.length === 0) return { synced: 0, failed: 0, errors: [] }

  const remaining = []
  const errors = []
  let synced = 0

  for (const entry of queue) {
    try {
      await buatTransaksiKasir({
        kasir,
        ...entry.payload,
        isOfflineMode: false,
      })
      synced += 1
    } catch (err) {
      remaining.push(entry)
      errors.push(`${entry.nomor_transaksi}: ${err.message}`)
    }
  }

  saveOfflineQueue(remaining)
  return { synced, failed: remaining.length, errors }
}

export async function fetchRiwayatHariIni(kasirId) {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  if (!isSupabaseConfigured) {
    const all = getLocalTrx()
    return all.filter(
      (t) =>
        t.kasir_id === kasirId &&
        new Date(t.created_at).getTime() >= startOfDay.getTime()
    )
  }

  const { data, error } = await supabase
    .from('transaksi')
    .select(
      `
      id, nomor_transaksi, nama_pelanggan, telepon_pelanggan, subtotal_kotor, diskon_nominal,
      total_harga, metode_bayar, jumlah_bayar, kembalian, status, catatan, created_at,
      transaksi_item (
        id, jenis_satuan, jumlah_meter, jumlah_roll, harga_satuan, subtotal,
        kain (nama, kode),
        warna_lot (nama_warna, kode_lot)
      ),
      permintaan_void (id, jenis, alasan, status, created_at)
    `
    )
    .eq('kasir_id', kasirId)
    .gte('created_at', startOfDay.toISOString())
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(
      'Gagal memuat riwayat transaksi hari ini dari Supabase. Coba muat ulang beberapa saat lagi.'
    )
  }

  return data || []
}

export async function ajukanVoidRetur({ transaksiId, jenis, alasan }) {
  if (!alasan || !alasan.trim()) {
    throw new Error('Alasan pengajuan void/retur wajib diisi.')
  }

  if (!isSupabaseConfigured) {
    const trxList = getLocalTrx()
    const updated = trxList.map((t) => {
      if (t.id !== transaksiId) return t
      return {
        ...t,
        status: 'void_diajukan',
        permintaan_void: [
          {
            id: `void-${Date.now()}`,
            jenis,
            alasan: alasan.trim(),
            status: 'menunggu',
            created_at: new Date().toISOString(),
          },
        ],
      }
    })
    saveLocalTrx(updated)
    return true
  }

  const { error } = await supabase.rpc('ajukan_void_transaksi', {
    p_transaksi_id: transaksiId,
    p_jenis: jenis,
    p_alasan: alasan.trim(),
  })

  if (error) {
    throw new Error(
      error.message ||
        'Gagal mengirim pengajuan void/retur. Periksa kembali alasan dan koneksi Anda.'
    )
  }

  return true
}

function catatAktivitasKasirLokal(userId, aksi, entitas, entitasId, detail = {}, user = null) {
  try {
    const key = 'sinar_batik_local_logs_v1'
    const logs = JSON.parse(localStorage.getItem(key) || '[]')
    logs.unshift({
      id: `local-log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      user_id: userId,
      aksi,
      entitas,
      entitas_id: entitasId ? String(entitasId) : null,
      detail,
      created_at: new Date().toISOString(),
      profiles: user ? { nama: user.nama, username: user.username } : undefined,
    })
    localStorage.setItem(key, JSON.stringify(logs.slice(0, 300)))
  } catch {
    // Log lokal tidak boleh menggagalkan transaksi/shift.
  }
}

export async function simpanTutupShift({
  kasirId,
  kasAwal,
  totalTunai,
  totalQris,
  totalTransfer,
  kasFisikAkhir,
  selisihKas,
  catatan,
}) {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_SHIFT_KEY)
    const list = raw ? JSON.parse(raw) : []
    list.unshift({
      id: `shift-${Date.now()}`,
      kasir_id: kasirId,
      kas_awal: kasAwal,
      total_tunai: totalTunai,
      total_qris: totalQris,
      total_transfer: totalTransfer,
      kas_fisik_akhir: kasFisikAkhir,
      selisih_kas: selisihKas,
      catatan: catatan || null,
      ditutup_pada: new Date().toISOString(),
    })
    localStorage.setItem(LOCAL_SHIFT_KEY, JSON.stringify(list))
    catatAktivitasKasirLokal(kasirId, 'tutup_shift', 'shift_kasir', list[0].id, {
      total_tunai: totalTunai,
      total_qris: totalQris,
      total_transfer: totalTransfer,
      selisih_kas: selisihKas,
    })
    return true
  }

  const { data: shiftRow, error } = await supabase.from('shift_kasir').insert({
    kasir_id: kasirId,
    kas_awal: kasAwal,
    total_tunai: totalTunai,
    total_qris: totalQris,
    total_transfer: totalTransfer,
    kas_fisik_akhir: kasFisikAkhir,
    selisih_kas: selisihKas,
    catatan: catatan || null,
  }).select('id').single()

  if (error) {
    throw new Error(
      'Gagal menyimpan laporan tutup shift ke Supabase. Periksa koneksi internet Anda.'
    )
  }

  return true
}
