import {
  supabase,
  isSupabaseConfigured,
  PIN_PASSWORD_PREFIX,
} from './supabaseClient'
import {
  getLocalUsersStore,
  saveLocalUsersStore,
} from './authService'

const LOCAL_KAIN_KEY = 'sinar_batik_local_kain_v1'
const LOCAL_LOGS_KEY = 'sinar_batik_local_logs_v1'
const LOCAL_STOK_LOG_KEY = 'sinar_batik_local_stok_log_v1'
const LOCAL_SETTINGS_KEY = 'sinar_batik_local_settings_v1'
const LOCAL_PEMASOK_KEY = 'sinar_batik_local_pemasok_v1'

const INITIAL_PEMASOK = [
  {
    id: 'p-1',
    nama: 'CV Mekar Textile',
    kota: 'Bandung',
    jenis_kain: 'Katun, Rayon',
    kontak_wa: '6281220011001',
    alamat: 'Jl. Cigondewah Kaler No. 18, Bandung',
    estimasi_kirim: '2-3 hari',
    syarat_bayar: 'tempo 14 hari',
    minimum_order: 'min 5 roll',
    catatan_kualitas: 'Warna stabil dan potongan rapi',
    aktif: true,
  },
  {
    id: 'p-2',
    nama: 'UD Solo Drill Jaya',
    kota: 'Solo',
    jenis_kain: 'Drill, Seragam',
    kontak_wa: '6281329002202',
    alamat: 'Jl. Slamet Riyadi No. 104, Solo',
    estimasi_kirim: '3 hari',
    syarat_bayar: 'tunai',
    minimum_order: 'min 3 roll',
    catatan_kualitas: 'Serat tebal, cocok untuk seragam',
    aktif: true,
  },
  {
    id: 'p-3',
    nama: 'Batik Pekalongan Sejahtera',
    kota: 'Pekalongan',
    jenis_kain: 'Batik Cap, Batik Tulis',
    kontak_wa: '6281568003303',
    alamat: 'Kampung Batik Kauman No. 9, Pekalongan',
    estimasi_kirim: '1 hari',
    syarat_bayar: 'tempo 7 hari',
    minimum_order: 'min 20 m',
    catatan_kualitas: 'Motif klasik, perhatikan kode lot',
    aktif: true,
  },
  {
    id: 'p-4',
    nama: 'PT Surabaya Tekstil Prima',
    kota: 'Surabaya',
    jenis_kain: 'Satin, Denim, Brokat',
    kontak_wa: '6281131004404',
    alamat: 'Kawasan Rungkut Industri Blok C-12',
    estimasi_kirim: '4-5 hari',
    syarat_bayar: 'transfer di muka',
    minimum_order: 'min 10 roll',
    catatan_kualitas: 'Kualitas ekspor, stok roll konsisten',
    aktif: true,
  },
]

const INITIAL_SETTINGS = [
  { kunci: 'nama_toko', nilai: 'Sinar Batik', keterangan: 'Nama toko yang tampil di aplikasi dan struk' },
  { kunci: 'batas_grosir_meter', nilai: '20', keterangan: 'Minimal pembelian meter untuk otomatis harga grosir' },
  { kunci: 'pajak_persen', nilai: '0', keterangan: 'Persentase pajak PPN opsional (0 jika tanpa pajak)' },
  { kunci: 'footer_struk', nilai: 'Terima kasih telah berbelanja di Sinar Batik.', keterangan: 'Catatan bagian bawah struk 58 mm' },
  { kunci: 'metode_bayar_aktif', nilai: 'tunai,qris,transfer', keterangan: 'Metode bayar yang aktif di kasir' },
  { kunci: 'maks_gagal_pin', nilai: '5', keterangan: 'Maksimal salah kata sandi sebelum akun dikunci' },
  { kunci: 'durasi_kunci_menit', nilai: '15', keterangan: 'Durasi penguncian akun setelah salah 5 kali' },
]

function appendLocalLog(actor, aksi, entitas, detail) {
  try {
    const raw = localStorage.getItem(LOCAL_LOGS_KEY)
    const list = raw ? JSON.parse(raw) : []
    list.unshift({
      id: `log-${Date.now()}`,
      aksi,
      entitas,
      detail,
      created_at: new Date().toISOString(),
      profiles: { nama: actor.nama, username: actor.username },
    })
    localStorage.setItem(LOCAL_LOGS_KEY, JSON.stringify(list.slice(0, 100)))
  } catch {
    // Abaikan
  }
}

// ----------------------------------------------------------------------------
// DASHBOARD & VOID APPROVAL (OWNER & MANAGER)
// ----------------------------------------------------------------------------

export async function fetchDashboardOwnerManager() {
  const now = new Date()
  const startOfDay = new Date(now)
  startOfDay.setHours(0, 0, 0, 0)

  const sevenDaysAgo = new Date(startOfDay)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  if (!isSupabaseConfigured) {
    return {
      omzetHariIni: 0,
      jumlahTransaksi: 0,
      totalMeterTerjual: 0,
      kainTerlarisHariIni: '-',
      omzetBulanIni: 0,
      meterBulanIni: 0,
      pemasokAktifCount: 0,
      trend7Hari: [],
      trendBulanIni: [],
      topKainBulanIni: [],
      pendingVoids: [],
    }
  }

  const [
    { data: trxMonth, error: trxErr },
    { data: voidList, error: voidErr },
    { count: pemasokCount },
  ] = await Promise.all([
    supabase
      .from('transaksi')
      .select(
        `
        id, total_harga, status, created_at,
        transaksi_item (jumlah_meter, kain (nama))
      `
      )
      .gte('created_at', sevenDaysAgo < monthStart ? sevenDaysAgo.toISOString() : monthStart.toISOString())
      .eq('status', 'selesai'),
    supabase
      .from('permintaan_void')
      .select(
        `
        id, jenis, alasan, status, created_at,
        transaksi (id, nomor_transaksi, total_harga, metode_bayar),
        profiles:diajukan_oleh (nama, username)
      `
      )
      .eq('status', 'menunggu')
      .order('created_at', { ascending: false }),
    supabase
      .from('pemasok')
      .select('*', { count: 'exact', head: true })
      .eq('aktif', true),
  ])

  if (trxErr) throw new Error('Gagal memuat ringkasan transaksi.')
  if (voidErr) throw new Error('Gagal memuat daftar permintaan void/retur.')

  let omzetHariIni = 0
  let jumlahTransaksi = 0
  let totalMeterTerjual = 0
  let omzetBulanIni = 0
  let meterBulanIni = 0
  const kainHariMap = {}
  const kainBulanMap = {}
  const trend7Map = {}
  const trendBulanMap = {}

  for (let d = 6; d >= 0; d--) {
    const dt = new Date(startOfDay)
    dt.setDate(dt.getDate() - d)
    const key = dt.toISOString().slice(0, 10)
    const label = dt.toLocaleDateString('id-ID', { weekday: 'short' })
    trend7Map[key] = { label, omzet: 0 }
  }

  ;(trxMonth || []).forEach((t) => {
    const dt = new Date(t.created_at)
    const amt = Number(t.total_harga) || 0
    const dateKey = dt.toISOString().slice(0, 10)

    if (dt >= startOfDay) {
      omzetHariIni += amt
      jumlahTransaksi += 1
    }

    if (dt >= monthStart) {
      omzetBulanIni += amt
      const dayNum = String(dt.getDate())
      trendBulanMap[dayNum] = (trendBulanMap[dayNum] || 0) + amt
    }

    if (trend7Map[dateKey]) {
      trend7Map[dateKey].omzet += amt
    }

    ;(t.transaksi_item || []).forEach((it) => {
      const m = Number(it.jumlah_meter) || 0
      const namaKain = it.kain?.nama || 'Lainnya'

      if (dt >= startOfDay) {
        totalMeterTerjual += m
        kainHariMap[namaKain] = (kainHariMap[namaKain] || 0) + m
      }
      if (dt >= monthStart) {
        meterBulanIni += m
        kainBulanMap[namaKain] = (kainBulanMap[namaKain] || 0) + m
      }
    })
  })

  const topKainHari = Object.entries(kainHariMap).sort((a, b) => b[1] - a[1])[0]
  const topKainBulanIni = Object.entries(kainBulanMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([nama, meter]) => ({ nama, meter: Number(meter.toFixed(1)) }))

  return {
    omzetHariIni,
    jumlahTransaksi,
    totalMeterTerjual: Number(totalMeterTerjual.toFixed(2)),
    kainTerlarisHariIni: topKainHari
      ? `${topKainHari[0]} (${topKainHari[1]} m)`
      : 'Belum ada',
    omzetBulanIni,
    meterBulanIni: Number(meterBulanIni.toFixed(1)),
    pemasokAktifCount: pemasokCount || 0,
    trend7Hari: Object.values(trend7Map),
    trendBulanIni: Object.entries(trendBulanMap).map(([label, omzet]) => ({
      label,
      omzet,
    })),
    topKainBulanIni,
    pendingVoids: voidList || [],
  }
}

export async function prosesPermintaanVoid({
  voidId,
  keputusan,
  kembalikanStok,
  catatanAdmin,
}) {
  if (!isSupabaseConfigured) return

  const { error } = await supabase.rpc('proses_permintaan_void', {
    p_void_id: voidId,
    p_keputusan: keputusan,
    p_kembalikan_stok: Boolean(kembalikanStok),
    p_catatan_admin: catatanAdmin || '',
  })

  if (error) {
    throw new Error(error.message || 'Gagal memproses permintaan void/retur.')
  }
}

// ----------------------------------------------------------------------------
// DATA KAIN & MODAL (OWNER & MANAGER)
// ----------------------------------------------------------------------------

export async function fetchKainWithModal() {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_KAIN_KEY)
    return raw ? JSON.parse(raw) : []
  }

  const { data, error } = await supabase
    .from('kain')
    .select(
      `
      id, kode, nama, bahan, lebar_cm, gramasi, harga_eceran, harga_grosir,
      grosir_min_meter, harga_roll, isi_roll_meter, sisa_meter,
      minimum_meter, rak, foto_url, aktif, hari_tidak_laku, terlaris,
      warna_lot (id, nama_warna, hex_warna, kode_lot, sisa_meter),
      kain_modal (modal_per_meter)
    `
    )
    .order('nama', { ascending: true })

  if (error && error.code === '42703') {
    const fallback = await supabase
      .from('kain')
      .select(
        `
        id, kode, nama, bahan, lebar_cm, harga_eceran, harga_grosir,
        grosir_min_meter, harga_roll, isi_roll_meter, sisa_meter,
        minimum_meter, rak, hari_tidak_laku, terlaris,
        warna_lot (id, nama_warna, hex_warna, kode_lot, sisa_meter),
        kain_modal (modal_per_meter)
      `
      )
      .order('nama', { ascending: true })
    if (fallback.error) {
      throw new Error(`Gagal memuat data master kain dan modal: ${fallback.error.message}`)
    }
    return fallback.data || []
  }

  if (error) {
    throw new Error(`Gagal memuat data master kain dan modal: ${error.message}`)
  }
  return data || []
}

export async function simpanDataKain(payload) {
  if (!isSupabaseConfigured) return payload.id || 'local-kain'

  const { data, error } = await supabase.rpc('admin_simpan_kain', {
    p_id: payload.id || null,
    p_kode: payload.kode,
    p_nama: payload.nama,
    p_bahan: payload.bahan,
    p_lebar_cm: Number(payload.lebar_cm),
    p_gramasi: payload.gramasi || '',
    p_harga_eceran: Number(payload.harga_eceran),
    p_harga_grosir: Number(payload.harga_grosir),
    p_grosir_min_meter: Number(payload.grosir_min_meter || 20),
    p_harga_roll: Number(payload.harga_roll),
    p_isi_roll_meter: Number(payload.isi_roll_meter),
    p_minimum_meter: Number(payload.minimum_meter),
    p_rak: payload.rak,
    p_foto_url: payload.foto_url || '',
    p_modal_per_meter: Number(payload.modal_per_meter || 0),
    p_warna_nama: payload.warna_nama || null,
    p_warna_hex: payload.warna_hex || '#1B263B',
    p_kode_lot: payload.kode_lot || 'L01',
    p_stok_awal: Number(payload.stok_awal || 0),
  })

  if (error) {
    throw new Error(error.message || 'Gagal menyimpan data kain.')
  }
  return data
}

export async function toggleStatusKain({ actor, kainId, aktif }) {
  if (!isSupabaseConfigured) return

  const { error } = await supabase
    .from('kain')
    .update({ aktif, updated_at: new Date().toISOString() })
    .eq('id', kainId)

  if (error) throw new Error('Gagal mengubah status aktif kain.')

  await supabase.from('log_aktivitas').insert({
    user_id: actor.id,
    aksi: aktif ? 'aktifkan_kain' : 'nonaktifkan_kain',
    entitas: 'kain',
    entitas_id: kainId,
    detail: { aktif },
  })
}

export async function tambahWarnaLot({
  kainId,
  namaWarna,
  hexWarna,
  kodeLot,
}) {
  if (!isSupabaseConfigured) return
  const { error } = await supabase.from('warna_lot').insert({
    kain_id: kainId,
    nama_warna: namaWarna.trim(),
    hex_warna: hexWarna || '#1B263B',
    kode_lot: kodeLot.trim().toUpperCase(),
    sisa_meter: 0,
  })
  if (error) throw new Error(error.message || 'Gagal menambah warna/lot baru.')
}

// ----------------------------------------------------------------------------
// PENGGUNA (OWNER & MANAGER)
// ----------------------------------------------------------------------------

export async function fetchUsersForManagement() {
  if (!isSupabaseConfigured) {
    return getLocalUsersStore().map(({ sandi: _s, ...u }) => u)
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, nama, email, peran, aktif, terkunci_hingga, created_at')
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error('Gagal memuat daftar karyawan dari Supabase.')
  }
  const { data: loginRows } = await supabase
    .from('log_aktivitas')
    .select('user_id, created_at')
    .eq('aksi', 'login')
    .order('created_at', { ascending: false })
    .limit(500)
  const lastLogin = new Map()
  ;(loginRows || []).forEach((row) => {
    if (!lastLogin.has(row.user_id)) lastLogin.set(row.user_id, row.created_at)
  })
  return (data || []).map((profile) => ({
    ...profile,
    last_login_at: lastLogin.get(profile.id) || null,
  }))
}

export async function tambahKaryawan({ actor, nama, username, peran, sandi }) {
  const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '')
  if (!nama.trim() || !cleanUsername) {
    throw new Error('Nama lengkap dan nama pengguna wajib diisi.')
  }
  if (!/^\d{6}$/.test(sandi)) {
    throw new Error('Kata sandi harus terdiri dari tepat 6 angka.')
  }
  if (actor.peran === 'manager' && peran === 'owner') {
    throw new Error('Manager tidak diizinkan membuat akun Owner.')
  }

  if (!isSupabaseConfigured) {
    const users = getLocalUsersStore()
    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      throw new Error(`Nama pengguna "${cleanUsername}" sudah digunakan.`)
    }
    const newUser = {
      id: `local-${Date.now()}`,
      username: cleanUsername,
      nama: nama.trim(),
      email: `${cleanUsername}@sinarbatik.app`,
      peran,
      aktif: true,
      sandi,
    }
    saveLocalUsersStore([...users, newUser])
    appendLocalLog(actor, 'tambah_karyawan', 'profiles', {
      username: cleanUsername,
      nama: nama.trim(),
      peran,
    })
    return newUser
  }

  const { error } = await supabase.rpc('admin_tambah_karyawan', {
    p_nama: nama.trim(),
    p_username: cleanUsername,
    p_peran: peran,
    p_sandi_6_angka: sandi,
    p_prefix: PIN_PASSWORD_PREFIX,
  })

  if (error) {
    throw new Error(error.message || 'Gagal menambahkan karyawan baru.')
  }
}

export async function resetSandiKaryawan({ actor, targetUser, sandiBaru }) {
  if (!/^\d{6}$/.test(sandiBaru)) {
    throw new Error('Kata sandi baru harus terdiri dari tepat 6 angka.')
  }
  if (actor.peran === 'manager' && targetUser.peran === 'owner') {
    throw new Error('Manager tidak diizinkan mengatur ulang kata sandi Owner.')
  }

  if (!isSupabaseConfigured) {
    const users = getLocalUsersStore()
    const updated = users.map((u) =>
      u.id === targetUser.id ? { ...u, sandi: sandiBaru } : u
    )
    saveLocalUsersStore(updated)
    appendLocalLog(actor, 'reset_kata_sandi', 'profiles', {
      username: targetUser.username,
      nama: targetUser.nama,
    })
    return
  }

  const { error } = await supabase.rpc('admin_reset_sandi', {
    p_target_id: targetUser.id,
    p_sandi_baru: sandiBaru,
    p_prefix: PIN_PASSWORD_PREFIX,
  })

  if (error) {
    throw new Error(error.message || 'Gagal mengatur ulang kata sandi.')
  }
}

export async function ubahStatusKaryawan({ actor, targetUser, aktif }) {
  if (targetUser.id === actor.id && !aktif) {
    throw new Error('Anda tidak dapat menonaktifkan akun Anda sendiri.')
  }
  if (actor.peran === 'manager' && targetUser.peran === 'owner') {
    throw new Error('Manager tidak diizinkan mengubah status akun Owner.')
  }

  if (!isSupabaseConfigured) {
    const users = getLocalUsersStore()
    const updated = users.map((u) =>
      u.id === targetUser.id ? { ...u, aktif } : u
    )
    saveLocalUsersStore(updated)
    appendLocalLog(
      actor,
      aktif ? 'aktifkan_karyawan' : 'nonaktifkan_karyawan',
      'profiles',
      { username: targetUser.username, nama: targetUser.nama, aktif }
    )
    return
  }

  const { error } = await supabase.rpc('admin_ubah_status_karyawan', {
    p_target_id: targetUser.id,
    p_aktif: aktif,
  })

  if (error) {
    throw new Error(error.message || 'Gagal mengubah status karyawan.')
  }
}

// ----------------------------------------------------------------------------
// STOK: KAIN MASUK, KAIN KELUAR, KOREKSI STOK, SISA POTONGAN
// ----------------------------------------------------------------------------

export async function catatKainMasuk({
  actor,
  kainId,
  warnaLotId,
  pemasokId,
  jumlahMeter,
  keterangan,
}) {
  const qty = Number(jumlahMeter)
  if (!qty || qty <= 0) {
    throw new Error('Jumlah meter harus lebih dari 0.')
  }

  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_KAIN_KEY)
    const list = raw ? JSON.parse(raw) : []
    const updated = list.map((k) => {
      if (k.id !== kainId) return k
      const lots = (k.warna_lot || []).map((w) =>
        w.id === warnaLotId
          ? { ...w, sisa_meter: Number((Number(w.sisa_meter) + qty).toFixed(2)) }
          : w
      )
      return {
        ...k,
        sisa_meter: Number((Number(k.sisa_meter) + qty).toFixed(2)),
        warna_lot: lots,
      }
    })
    localStorage.setItem(LOCAL_KAIN_KEY, JSON.stringify(updated))
    appendLocalLog(actor, 'kain_masuk', 'kain', { kainId, jumlahMeter: qty })
    return
  }

  const { error } = await supabase.rpc('catat_kain_masuk', {
    p_kain_id: kainId,
    p_warna_lot_id: warnaLotId || null,
    p_pemasok_id: pemasokId || null,
    p_jumlah_meter: qty,
    p_keterangan: keterangan || 'Kain Masuk',
  })

  if (error) {
    throw new Error(error.message || 'Gagal mencatat Kain Masuk.')
  }
}

export async function catatKainKeluar({
  actor,
  kainId,
  warnaLotId,
  jumlahMeter,
  alasan,
}) {
  const qty = Number(jumlahMeter)
  if (!qty || qty <= 0) {
    throw new Error('Jumlah meter harus lebih dari 0.')
  }
  if (!alasan || !alasan.trim()) {
    throw new Error('Alasan Kain Keluar wajib diisi.')
  }

  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_KAIN_KEY)
    const list = raw ? JSON.parse(raw) : []
    const targetKain = list.find((k) => k.id === kainId)
    if (!targetKain) throw new Error('Kain tidak ditemukan.')
    const targetLot = (targetKain.warna_lot || []).find(
      (w) => w.id === warnaLotId
    )
    if (targetLot && Number(targetLot.sisa_meter) < qty) {
      throw new Error(
        `Sisa Meter lot ${targetLot.kode_lot} tidak mencukupi (tersedia ${targetLot.sisa_meter} m).`
      )
    }
    if (Number(targetKain.sisa_meter) < qty) {
      throw new Error(
        `Sisa Meter kain ${targetKain.nama} tidak mencukupi (tersedia ${targetKain.sisa_meter} m).`
      )
    }

    const updated = list.map((k) => {
      if (k.id !== kainId) return k
      const lots = (k.warna_lot || []).map((w) =>
        w.id === warnaLotId
          ? { ...w, sisa_meter: Number((Number(w.sisa_meter) - qty).toFixed(2)) }
          : w
      )
      return {
        ...k,
        sisa_meter: Number((Number(k.sisa_meter) - qty).toFixed(2)),
        warna_lot: lots,
      }
    })
    localStorage.setItem(LOCAL_KAIN_KEY, JSON.stringify(updated))
    appendLocalLog(actor, 'kain_keluar', 'kain', {
      kainId,
      jumlahMeter: qty,
      alasan: alasan.trim(),
    })
    return
  }

  const { error } = await supabase.rpc('catat_kain_keluar', {
    p_kain_id: kainId,
    p_warna_lot_id: warnaLotId || null,
    p_jumlah_meter: qty,
    p_alasan: alasan.trim(),
  })

  if (error) {
    throw new Error(error.message || 'Gagal mencatat Kain Keluar.')
  }
}

export async function catatKoreksiStok({
  kainId,
  warnaLotId,
  sisaAktual,
  alasan,
}) {
  if (!isSupabaseConfigured) return
  const { error } = await supabase.rpc('catat_koreksi_stok', {
    p_kain_id: kainId,
    p_warna_lot_id: warnaLotId || null,
    p_sisa_aktual: Number(sisaAktual),
    p_alasan: alasan,
  })
  if (error) throw new Error(error.message || 'Gagal menyimpan koreksi stok.')
}

export async function catatSisaPotongan({
  kainId,
  warnaLotId,
  jumlahMeter,
  keterangan,
}) {
  if (!isSupabaseConfigured) return
  const { error } = await supabase.rpc('catat_sisa_potongan', {
    p_kain_id: kainId,
    p_warna_lot_id: warnaLotId || null,
    p_jumlah_meter: Number(jumlahMeter),
    p_keterangan: keterangan || '',
  })
  if (error) throw new Error(error.message || 'Gagal mencatat sisa potongan.')
}

// ----------------------------------------------------------------------------
// PEMASOK (OWNER & MANAGER)
// ----------------------------------------------------------------------------

export async function fetchPemasokList() {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_PEMASOK_KEY)
    return raw ? JSON.parse(raw) : INITIAL_PEMASOK
  }
  const { data, error } = await supabase
    .from('pemasok')
    .select('*')
    .order('nama', { ascending: true })
  if (error) throw new Error('Gagal memuat daftar pemasok.')
  return data || []
}

export async function simpanPemasok(payload) {
  if (!isSupabaseConfigured) return
  if (payload.id) {
    const { error } = await supabase
      .from('pemasok')
      .update({
        nama: payload.nama.trim(),
        kota: payload.kota.trim(),
        jenis_kain: payload.jenis_kain || null,
        kontak_wa: payload.kontak_wa || null,
        alamat: payload.alamat || null,
        estimasi_kirim: payload.estimasi_kirim.trim(),
        syarat_bayar: payload.syarat_bayar.trim(),
        minimum_order: payload.minimum_order.trim(),
        catatan_kualitas: payload.catatan_kualitas || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payload.id)
    if (error) throw new Error(error.message || 'Gagal memperbarui pemasok.')
  } else {
    const { error } = await supabase.from('pemasok').insert({
      nama: payload.nama.trim(),
      kota: payload.kota.trim(),
      jenis_kain: payload.jenis_kain || null,
      kontak_wa: payload.kontak_wa || null,
      alamat: payload.alamat || null,
      estimasi_kirim: payload.estimasi_kirim.trim(),
      syarat_bayar: payload.syarat_bayar.trim(),
      minimum_order: payload.minimum_order.trim(),
      catatan_kualitas: payload.catatan_kualitas || null,
    })
    if (error) throw new Error(error.message || 'Gagal menambah pemasok.')
  }
}

export async function fetchRiwayatPemasok(pemasokId) {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('stok_log')
    .select('id, perubahan_meter, keterangan, created_at, kain(nama, kode)')
    .eq('pemasok_id', pemasokId)
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) throw new Error('Gagal memuat riwayat pembelian pemasok.')
  return data || []
}

// ----------------------------------------------------------------------------
// PELANGGAN (OWNER & MANAGER)
// ----------------------------------------------------------------------------

export async function fetchPelangganList() {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase
    .from('pelanggan')
    .select('*')
    .order('nama', { ascending: true })
  if (error) throw new Error('Gagal memuat daftar pelanggan.')
  return data || []
}

export async function simpanPelanggan(payload) {
  if (!isSupabaseConfigured) return
  if (payload.id) {
    const { error } = await supabase
      .from('pelanggan')
      .update({
        nama: payload.nama.trim(),
        telepon: payload.telepon || null,
        alamat: payload.alamat || null,
        tipe: payload.tipe || 'umum',
        catatan: payload.catatan || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payload.id)
    if (error) throw new Error(error.message || 'Gagal memperbarui data pelanggan.')
  } else {
    const { error } = await supabase.from('pelanggan').insert({
      nama: payload.nama.trim(),
      telepon: payload.telepon || null,
      alamat: payload.alamat || null,
      tipe: payload.tipe || 'umum',
      catatan: payload.catatan || null,
    })
    if (error) throw new Error(error.message || 'Gagal menambah pelanggan baru.')
  }
}

// ----------------------------------------------------------------------------
// LAPORAN PENJUALAN & KAIN LAKU (OWNER & MANAGER)
// ----------------------------------------------------------------------------


async function getBuktiPembayaranUrl(path) {
  if (!path) return null
  const { data, error } = await supabase.storage
    .from('bukti-pembayaran')
    .createSignedUrl(path, 300)
  if (error) return null
  return data?.signedUrl || null
}

export async function fetchLaporanData({ tanggal, bulan }) {
  if (!isSupabaseConfigured) {
    return {
      harian: {
        omzet: 0,
        jumlahTransaksi: 0,
        totalMeter: 0,
        rataRata: 0,
        perMetode: [],
        perKasir: [],
        perKain: [],
      },
      bulanan: {
        omzet: 0,
        totalModal: 0,
        labaKotor: 0,
        totalMeterMasuk: 0,
        perHari: [],
        perBahan: [],
      },
      kainLaku: {
        peringkat: [],
        tidakLaku: [],
        perluRestok: [],
      },
    }
  }

  const dayStart = new Date(`${tanggal}T00:00:00`)
  const dayEnd = new Date(`${tanggal}T23:59:59.999`)

  const [yearStr, monthStr] = bulan.split('-')
  const monthStart = new Date(Number(yearStr), Number(monthStr) - 1, 1)
  const monthEnd = new Date(Number(yearStr), Number(monthStr), 0, 23, 59, 59, 999)

  const [
    { data: trxDay, error: errDay },
    { data: trxMonth, error: errMonth },
    { data: kainList, error: errKain },
    { data: stokMasukMonth },
  ] = await Promise.all([
    supabase
      .from('transaksi')
      .select(
        `
        id, nomor_transaksi, nama_pelanggan, total_harga, metode_bayar, status, created_at, bukti_pembayaran_path,
        profiles:kasir_id (nama, username),
        transaksi_item (jumlah_meter, jumlah_roll, jenis_satuan, harga_satuan, subtotal, kain_id, warna_lot_id, kain (kode, nama, bahan), warna_lot (nama_warna, kode_lot))
      `
      )
      .gte('created_at', dayStart.toISOString())
      .lte('created_at', dayEnd.toISOString())
      .eq('status', 'selesai'),
    supabase
      .from('transaksi')
      .select(
        `
        id, nomor_transaksi, nama_pelanggan, total_harga, metode_bayar, status, created_at, bukti_pembayaran_path,
        profiles:kasir_id (nama, username),
        transaksi_item (jumlah_meter, jumlah_roll, jenis_satuan, harga_satuan, subtotal, kain_id, warna_lot_id, kain (kode, nama, bahan), warna_lot (nama_warna, kode_lot))
      `
      )
      .gte('created_at', monthStart.toISOString())
      .lte('created_at', monthEnd.toISOString())
      .eq('status', 'selesai'),
    supabase
      .from('kain')
      .select('id, kode, nama, bahan, foto_url, sisa_meter, minimum_meter, hari_tidak_laku, terlaris, kain_modal (modal_per_meter)'),
    supabase
      .from('stok_log')
      .select('perubahan_meter')
      .eq('jenis', 'kain_masuk')
      .gte('created_at', monthStart.toISOString())
      .lte('created_at', monthEnd.toISOString()),
  ])

  if (errDay || errMonth || errKain) {
    throw new Error('Gagal memuat data laporan dari Supabase.')
  }

  const modalMap = {}
  ;(kainList || []).forEach((k) => {
    const m = Array.isArray(k.kain_modal)
      ? k.kain_modal[0]?.modal_per_meter
      : k.kain_modal?.modal_per_meter
    modalMap[k.id] = Number(m) || 0
  })

  const buktiUrlCache = new Map()
  const getCachedBuktiUrl = async (path) => {
    if (!path) return null
    if (!buktiUrlCache.has(path)) {
      buktiUrlCache.set(path, getBuktiPembayaranUrl(path))
    }
    return buktiUrlCache.get(path)
  }

  const dayBuktiUrls = await Promise.all(
    (trxDay || []).map((t) => getCachedBuktiUrl(t.bukti_pembayaran_path))
  )
  const monthBuktiUrls = await Promise.all(
    (trxMonth || []).map((t) => getCachedBuktiUrl(t.bukti_pembayaran_path))
  )
  const dayBuktiMap = new Map(
    (trxDay || []).map((t, index) => [t.id, dayBuktiUrls[index]])
  )
  const monthBuktiMap = new Map(
    (trxMonth || []).map((t, index) => [t.id, monthBuktiUrls[index]])
  )

  // Hitung Harian
  let omzetHarian = 0
  let meterHarian = 0
  const metodeMap = {}
  const kasirMap = {}
  const kainDayMap = {}
  const rincianTransaksi = []

  ;(trxDay || []).forEach((t) => {
    const amt = Number(t.total_harga) || 0
    omzetHarian += amt
    metodeMap[t.metode_bayar] = (metodeMap[t.metode_bayar] || 0) + amt
    const kName = t.profiles?.nama || 'Kasir'
    kasirMap[kName] = (kasirMap[kName] || 0) + amt

    ;(t.transaksi_item || []).forEach((it) => {
      const m = Number(it.jumlah_meter) || 0
      meterHarian += m
      const nama = it.kain?.nama || 'Kain'
      if (!kainDayMap[nama]) kainDayMap[nama] = { nama, meter: 0, omzet: 0 }
      kainDayMap[nama].meter += m
      kainDayMap[nama].omzet += Number(it.subtotal) || 0
      rincianTransaksi.push({
        tanggal: t.created_at, nomor: t.nomor_transaksi, kode: it.kain?.kode || '-',
        kain: it.kain?.nama || 'Kain', warna: it.warna_lot?.nama_warna || '-',
        lot: it.warna_lot?.kode_lot || '-', satuan: it.jenis_satuan || 'eceran',
        jumlahMeter: m, jumlahRoll: Number(it.jumlah_roll) || 0,
        hargaSatuan: Number(it.harga_satuan) || 0, subtotal: Number(it.subtotal) || 0,
        pelanggan: t.nama_pelanggan || 'Umum', kasir: t.profiles?.nama || 'Kasir',
        usernameKasir: t.profiles?.username || '-', metode: t.metode_bayar || '-',
        buktiPembayaranUrl: dayBuktiMap.get(t.id) || null,
        totalTransaksi: Number(t.total_harga) || 0,
      })
    })
  })

  // Hitung Bulanan & Peringkat Kain Laku
  let omzetBulan = 0
  let modalBulan = 0
  const dayTrendMap = {}
  const bahanMap = {}
  const rankMap = {}
  const rincianTransaksiBulanan = []

  ;(trxMonth || []).forEach((t) => {
    const amt = Number(t.total_harga) || 0
    omzetBulan += amt
    const dKey = new Date(t.created_at).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
    })
    dayTrendMap[dKey] = (dayTrendMap[dKey] || 0) + amt

    ;(t.transaksi_item || []).forEach((it) => {
      const m = Number(it.jumlah_meter) || 0
      const sub = Number(it.subtotal) || 0
      const mod = m * (modalMap[it.kain_id] || 0)
      modalBulan += mod

      const bahan = it.kain?.bahan || 'Lainnya'
      if (!bahanMap[bahan]) bahanMap[bahan] = { bahan, meter: 0, omzet: 0 }
      bahanMap[bahan].meter += m
      bahanMap[bahan].omzet += sub

      const kId = it.kain_id
      if (!rankMap[kId]) {
        rankMap[kId] = {
          kode: it.kain?.kode || '-',
          nama: it.kain?.nama || 'Kain',
          meter: 0,
          omzet: 0,
          laba: 0,
        }
      }
      rankMap[kId].meter += m
      rankMap[kId].omzet += sub
      rankMap[kId].laba += sub - mod
      rincianTransaksiBulanan.push({
        tanggal: t.created_at, nomor: t.nomor_transaksi, kode: it.kain?.kode || '-',
        kain: it.kain?.nama || 'Kain', warna: it.warna_lot?.nama_warna || '-',
        lot: it.warna_lot?.kode_lot || '-', satuan: it.jenis_satuan || 'eceran',
        jumlahMeter: m, jumlahRoll: Number(it.jumlah_roll) || 0,
        hargaSatuan: Number(it.harga_satuan) || 0, subtotal: sub,
        pelanggan: t.nama_pelanggan || 'Umum', kasir: t.profiles?.nama || 'Kasir',
        usernameKasir: t.profiles?.username || '-', metode: t.metode_bayar || '-',
        buktiPembayaranUrl: monthBuktiMap.get(t.id) || null,
        totalTransaksi: Number(t.total_harga) || 0,
      })
    })
  })

  const totalMeterMasuk = (stokMasukMonth || []).reduce(
    (acc, s) => acc + (Number(s.perubahan_meter) || 0),
    0
  )

  return {
    harian: {
      omzet: omzetHarian,
      jumlahTransaksi: (trxDay || []).length,
      totalMeter: Number(meterHarian.toFixed(2)),
      rataRata:
        trxDay && trxDay.length > 0
          ? Math.round(omzetHarian / trxDay.length)
          : 0,
      perMetode: Object.entries(metodeMap).map(([metode, total]) => ({
        metode,
        total,
      })),
      perKasir: Object.entries(kasirMap).map(([nama, total]) => ({
        nama,
        total,
      })),
      perKain: Object.values(kainDayMap).sort((a, b) => b.omzet - a.omzet),
      rincianTransaksi: rincianTransaksi.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal)),
    },
    bulanan: {
      omzet: omzetBulan,
      totalModal: Math.round(modalBulan),
      labaKotor: Math.round(omzetBulan - modalBulan),
      totalMeterMasuk: Number(totalMeterMasuk.toFixed(2)),
      perHari: Object.entries(dayTrendMap).map(([tanggalLabel, total]) => ({
        tanggalLabel,
        total,
      })),
      perBahan: Object.values(bahanMap).sort((a, b) => b.omzet - a.omzet),
      rincianTransaksi: rincianTransaksiBulanan.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal)),
    },
    kainLaku: {
      peringkat: Object.values(rankMap).sort((a, b) => b.meter - a.meter),
      tidakLaku: (kainList || []).filter((k) => Number(k.hari_tidak_laku) >= 90),
      perluRestok: (kainList || []).filter(
        (k) => k.terlaris && Number(k.sisa_meter) <= Number(k.minimum_meter)
      ),
    },
  }
}

// ----------------------------------------------------------------------------
// RIWAYAT STOK, LOG AKTIVITAS, & PENGATURAN
// ----------------------------------------------------------------------------

export async function fetchStokLogs() {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_STOK_LOG_KEY)
    return raw ? JSON.parse(raw) : []
  }
  const { data, error } = await supabase
    .from('stok_log')
    .select('*, kain(nama, kode), warna_lot(nama_warna, kode_lot), pemasok(nama), profiles(nama)')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw new Error('Gagal memuat riwayat keluar-masuk stok.')
  return data || []
}

export async function fetchLogAktivitas() {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_LOGS_KEY)
    return raw ? JSON.parse(raw) : []
  }
  const { data, error } = await supabase
    .from('log_aktivitas')
    .select('*, profiles(nama, username)')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw new Error('Gagal memuat log aktivitas.')
  return data || []
}

export async function fetchPengaturanList() {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY)
    return raw ? JSON.parse(raw) : INITIAL_SETTINGS
  }
  const { data, error } = await supabase
    .from('pengaturan')
    .select('*')
    .order('kunci', { ascending: true })
  if (error) throw new Error('Gagal memuat pengaturan toko.')
  return data || []
}

export async function simpanPengaturan({ kunci, nilai }) {
  if (!isSupabaseConfigured) {
    const list = await fetchPengaturanList()
    const exists = list.some((item) => item.kunci === kunci)
    const updated = exists
      ? list.map((item) => (item.kunci === kunci ? { ...item, nilai } : item))
      : [...list, { kunci, nilai, keterangan: null }]
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(updated))
    return
  }
  const { error } = await supabase
    .from('pengaturan')
    .upsert(
      { kunci, nilai, updated_at: new Date().toISOString() },
      { onConflict: 'kunci' }
    )
  if (error) {
    throw new Error(`Gagal menyimpan pengaturan (${error.message}). Pastikan akun memiliki izin Owner dan tabel pengaturan sudah dimigrasikan.`)
  }
}


// ----------------------------------------------------------------------------
// PENCARIAN GLOBAL APLIKASI
// ----------------------------------------------------------------------------
export async function searchGlobalApp(query) {
  const q = String(query || '').trim()
  if (q.length < 2) return []
  if (!isSupabaseConfigured) {
    const kainRaw = localStorage.getItem(LOCAL_KAIN_KEY)
    const kain = kainRaw ? JSON.parse(kainRaw) : []
    return kain.filter((x) => `${x.nama} ${x.kode} ${x.bahan}`.toLowerCase().includes(q.toLowerCase()))
      .slice(0, 8).map((x) => ({ id: x.id, type: 'Kain', title: x.nama, subtitle: x.kode, route: 'data-kain' }))
  }
  const pattern = `%${q.replace(/[%_,]/g, ' ')}%`
  const requests = await Promise.allSettled([
    supabase.from('kain').select('id,nama,kode,bahan,rak').or(`nama.ilike.${pattern},kode.ilike.${pattern},bahan.ilike.${pattern},rak.ilike.${pattern}`).limit(6),
    supabase.from('pemasok').select('id,nama,kota,kontak_wa').or(`nama.ilike.${pattern},kota.ilike.${pattern},kontak_wa.ilike.${pattern}`).limit(4),
    supabase.from('pelanggan').select('id,nama,telepon').or(`nama.ilike.${pattern},telepon.ilike.${pattern}`).limit(4),
    supabase.from('transaksi').select('id,nomor_transaksi,nama_pelanggan,total_harga,created_at').or(`nomor_transaksi.ilike.${pattern},nama_pelanggan.ilike.${pattern}`).order('created_at',{ascending:false}).limit(5),
    supabase.from('profiles').select('id,nama,username,peran').or(`nama.ilike.${pattern},username.ilike.${pattern}`).limit(4),
  ])
  const results = []
  const add = (idx, type, route, map) => {
    const result = requests[idx]
    if (result.status !== 'fulfilled' || result.value.error) return
    ;(result.value.data || []).forEach((row) => results.push(map(row, type, route)))
  }
  add(0,'Kain','stok-kain',(r,type,route)=>({id:r.id,type,title:r.nama,subtitle:`${r.kode} · ${r.bahan} · Rak ${r.rak}`,route}))
  add(1,'Pemasok','pemasok',(r,type,route)=>({id:r.id,type,title:r.nama,subtitle:[r.kota,r.kontak_wa].filter(Boolean).join(' · '),route}))
  add(2,'Pelanggan','pelanggan',(r,type,route)=>({id:r.id,type,title:r.nama,subtitle:r.telepon||'Tanpa nomor telepon',route}))
  add(3,'Transaksi','laporan',(r,type,route)=>({id:r.id,type,title:r.nomor_transaksi,subtitle:`${r.nama_pelanggan||'Pelanggan umum'} · Rp ${Number(r.total_harga||0).toLocaleString('id-ID')}`,route}))
  add(4,'Pengguna','pengguna',(r,type,route)=>({id:r.id,type,title:r.nama,subtitle:`@${r.username} · ${r.peran}`,route}))
  return results.slice(0,18)
}

// ----------------------------------------------------------------------------
// NOTIFIKASI OPERASIONAL (sumber data langsung dari Supabase)
// ----------------------------------------------------------------------------
export async function fetchOperationalNotifications(userId) {
  if (!isSupabaseConfigured) return []
  const [voidRes, kainRes, readRes] = await Promise.all([
    supabase.from('permintaan_void').select('id,jenis,alasan,status,created_at,transaksi(nomor_transaksi,total_harga),profiles:diajukan_oleh(nama)').eq('status','menunggu').order('created_at',{ascending:false}).limit(30),
    supabase.from('kain').select('id,kode,nama,sisa_meter,minimum_meter,hari_tidak_laku,terlaris').eq('aktif',true),
    supabase.from('notifikasi_baca').select('notification_key').eq('user_id',userId),
  ])
  // Setiap sumber notifikasi berdiri sendiri. Jika tabel status baca belum
  // tersedia/izin belum benar, notifikasi tetap ditampilkan sebagai belum dibaca.
  const items = []
  ;(!voidRes.error ? (voidRes.data||[]) : []).forEach((v)=>items.push({key:`${v.jenis}:${v.id}`,type:'approval',title:`Menunggu persetujuan ${v.jenis==='retur'?'retur':'void'}`,detail:`${v.profiles?.nama||'Kasir'} mengajukan ${v.jenis} untuk transaksi ${v.transaksi?.nomor_transaksi||'-'}. ${v.alasan}`,created_at:v.created_at,route:'beranda',priority:'tinggi'}))
  ;(!kainRes.error ? (kainRes.data||[]) : []).forEach((k)=>{
    const stock=Number(k.sisa_meter)||0, min=Number(k.minimum_meter)||0, days=Number(k.hari_tidak_laku)||0
    if(days>=365) items.push({key:`deadstock:${k.id}`,type:'deadstock',title:'Kain tidak laku lebih dari 1 tahun',detail:`${k.nama} (${k.kode}) tidak terjual selama ${days} hari. Pertimbangkan promo atau obral.`,created_at:null,route:'kain-laku',priority:'sedang'})
    if(k.terlaris && stock<=min) items.push({key:`restock:${k.id}`,type:'restock',title:'Kain laris dengan stok menipis',detail:`${k.nama} (${k.kode}) termasuk kain terlaris, tetapi stok tersisa ${stock} m (minimum ${min} m). Hubungi pemasok untuk restok.`,created_at:null,route:'stok-kain',priority:'tinggi'})
    else if(stock>0 && stock<=min) items.push({key:`lowstock:${k.id}`,type:'stock',title:'Stok kain menipis',detail:`${k.nama} (${k.kode}) tersisa ${stock} m, batas minimum ${min} m.`,created_at:null,route:'stok-kain',priority:'sedang'})
  })
  const read = new Set((!readRes.error ? (readRes.data||[]) : []).map((x)=>x.notification_key))
  return items.map((x)=>({...x,read:read.has(x.key)})).sort((a,b)=>Number(a.read)-Number(b.read) || (a.priority==='tinggi'?-1:1))
}

export async function markOperationalNotificationRead(userId, notificationKey) {
  if (!isSupabaseConfigured) return
  const {error}=await supabase.from('notifikasi_baca').upsert({user_id:userId,notification_key:notificationKey,read_at:new Date().toISOString()},{onConflict:'user_id,notification_key'})
  if(error) throw new Error(error.message||'Gagal memperbarui status notifikasi.')
}
