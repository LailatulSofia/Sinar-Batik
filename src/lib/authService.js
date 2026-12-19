import {
  supabase,
  isSupabaseConfigured,
  PIN_PASSWORD_PREFIX,
} from './supabaseClient'

const MAX_ATTEMPTS = 5
const LOCK_DURATION_MS = 15 * 60 * 1000
const LOCK_STORAGE_KEY = 'sinar_batik_login_locks_v2'
const LOCAL_USERS_KEY = 'sinar_batik_local_users_v2'
const LOCAL_ACTIVITY_KEY = 'sinar_batik_local_logs_v1'

async function catatAktivitas(user, aksi, detail = {}) {
  if (!user?.id) return
  const row = {
    user_id: user.id,
    aksi,
    entitas: 'sesi_pengguna',
    entitas_id: String(user.id),
    detail,
  }

  if (isSupabaseConfigured && user.mode !== 'local') {
    const { error } = await supabase.from('log_aktivitas').insert(row)
    if (error) console.error('Gagal mencatat aktivitas:', error.message)
    return
  }

  try {
    const logs = JSON.parse(localStorage.getItem(LOCAL_ACTIVITY_KEY) || '[]')
    logs.unshift({
      id: `local-log-${Date.now()}`,
      ...row,
      created_at: new Date().toISOString(),
      profiles: { nama: user.nama, username: user.username },
    })
    localStorage.setItem(LOCAL_ACTIVITY_KEY, JSON.stringify(logs.slice(0, 300)))
  } catch (error) {
    console.error('Gagal menyimpan log lokal:', error)
  }
}

export const INITIAL_LOCAL_USERS = [
  {
    id: 'local-owner-1',
    username: 'lailatulsofia',
    nama: 'Lailatul Sofia',
    email: 'lailatulsofia@sinarbatik.app',
    peran: 'owner',
    aktif: true,
    sandi: '111111',
  },
  {
    id: 'local-manager-1',
    username: 'hendrakurniawan',
    nama: 'Hendra Kurniawan',
    email: 'hendrakurniawan@sinarbatik.app',
    peran: 'manager',
    aktif: true,
    sandi: '222222',
  },
  {
    id: 'local-gudang-1',
    username: 'sitidewisetiani',
    nama: 'Siti Dewi Setiani',
    email: 'sitidewisetiani@sinarbatik.app',
    peran: 'admin_gudang',
    aktif: true,
    sandi: '333333',
  },
  {
    id: 'local-kasir-1',
    username: 'rina',
    nama: 'Rina',
    email: 'rina@sinarbatik.app',
    peran: 'kasir',
    aktif: true,
    sandi: '444444',
  },
  {
    id: 'local-kasir-2',
    username: 'dedi',
    nama: 'Dedi',
    email: 'dedi@sinarbatik.app',
    peran: 'kasir',
    aktif: true,
    sandi: '555555',
  },
  {
    id: 'local-kasir-3',
    username: 'agus',
    nama: 'Agus',
    email: 'agus@sinarbatik.app',
    peran: 'kasir',
    aktif: false,
    sandi: '666666',
  },
]

export function getLocalUsersStore() {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY)
    if (raw) return JSON.parse(raw)
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(INITIAL_LOCAL_USERS))
    return INITIAL_LOCAL_USERS
  } catch {
    return INITIAL_LOCAL_USERS
  }
}

export function saveLocalUsersStore(users) {
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users))
  } catch {
    // Abaikan jika storage penuh
  }
}

function readLockStore() {
  try {
    const raw = localStorage.getItem(LOCK_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeLockStore(store) {
  try {
    localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Abaikan
  }
}

function getLocalLockState(usernameKey) {
  const store = readLockStore()
  const entry = store[usernameKey]
  if (!entry) return { count: 0, lockedUntil: null }

  if (entry.lockedUntil && new Date(entry.lockedUntil).getTime() <= Date.now()) {
    delete store[usernameKey]
    writeLockStore(store)
    return { count: 0, lockedUntil: null }
  }
  return entry
}

function recordLocalFailure(usernameKey) {
  const store = readLockStore()
  const current = getLocalLockState(usernameKey)
  const nextCount = (current.count || 0) + 1
  const lockedUntil =
    nextCount >= MAX_ATTEMPTS
      ? new Date(Date.now() + LOCK_DURATION_MS).toISOString()
      : null

  store[usernameKey] = { count: nextCount, lockedUntil }
  writeLockStore(store)
  return { count: nextCount, lockedUntil }
}

function clearLocalFailure(usernameKey) {
  const store = readLockStore()
  if (store[usernameKey]) {
    delete store[usernameKey]
    writeLockStore(store)
  }
}

export function formatLockTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export async function loginWithUsernamePassword(rawUsername, password) {
  const username = (rawUsername || '').trim().toLowerCase()

  if (!username || !password) {
    return {
      ok: false,
      error: 'Masukkan nama pengguna dan kata sandi terlebih dahulu.',
    }
  }

  const localLock = getLocalLockState(username)
  if (
    localLock.lockedUntil &&
    new Date(localLock.lockedUntil).getTime() > Date.now()
  ) {
    return {
      ok: false,
      error: `Terlalu banyak percobaan gagal. Akun dikunci 15 menit hingga pukul ${formatLockTime(
        localLock.lockedUntil
      )}.`,
    }
  }

  // Mode simulasi lokal jika .env Supabase belum dikonfigurasi
  if (!isSupabaseConfigured) {
    const users = getLocalUsersStore()
    const found = users.find((u) => u.username.toLowerCase() === username)

    if (!found || found.sandi !== password) {
      const fail = recordLocalFailure(username)
      if (fail.lockedUntil) {
        return {
          ok: false,
          error: `Terlalu banyak percobaan gagal. Akun dikunci 15 menit hingga pukul ${formatLockTime(
            fail.lockedUntil
          )}.`,
        }
      }
      const remaining = MAX_ATTEMPTS - fail.count
      return {
        ok: false,
        error: `Nama pengguna atau kata sandi salah. Periksa lagi. Sisa percobaan: ${remaining} dari ${MAX_ATTEMPTS}.`,
      }
    }

    if (!found.aktif) {
      return {
        ok: false,
        error: 'Akun ini tidak aktif. Hubungi Manager atau Owner.',
      }
    }

    clearLocalFailure(username)
    const sessionUser = {
      id: found.id,
      username: found.username,
      nama: found.nama,
      email: found.email,
      peran: found.peran,
      aktif: found.aktif,
      mode: 'local',
    }
    sessionStorage.setItem('sinar_batik_local_user', JSON.stringify(sessionUser))
    await catatAktivitas(sessionUser, 'login', { metode: 'username_password' })
    return { ok: true, user: sessionUser }
  }

  // Mode Supabase Auth
  const { data: statusRows, error: statusErr } = await supabase.rpc(
    'cek_status_login_username',
    { p_username: username }
  )

  if (statusErr) {
    return {
      ok: false,
      error:
        'Tidak dapat terhubung ke layanan masuk. Periksa koneksi internet Anda lalu coba lagi.',
    }
  }

  const userInfo = Array.isArray(statusRows) ? statusRows[0] : statusRows

  if (!userInfo) {
    const fail = recordLocalFailure(username)
    if (fail.lockedUntil) {
      return {
        ok: false,
        error: `Terlalu banyak percobaan gagal. Akun dikunci 15 menit hingga pukul ${formatLockTime(
          fail.lockedUntil
        )}.`,
      }
    }
    const remaining = MAX_ATTEMPTS - fail.count
    return {
      ok: false,
      error: `Nama pengguna atau kata sandi salah. Periksa lagi. Sisa percobaan: ${remaining} dari ${MAX_ATTEMPTS}.`,
    }
  }

  if (
    userInfo.terkunci_hingga &&
    new Date(userInfo.terkunci_hingga).getTime() > Date.now()
  ) {
    return {
      ok: false,
      error: `Terlalu banyak percobaan gagal. Akun dikunci 15 menit hingga pukul ${formatLockTime(
        userInfo.terkunci_hingga
      )}.`,
    }
  }

  if (!userInfo.aktif) {
    return {
      ok: false,
      error: 'Akun ini tidak aktif. Hubungi Manager atau Owner.',
    }
  }

  const fullPassword = `${PIN_PASSWORD_PREFIX}${password}`
  const { data, error } = await supabase.auth.signInWithPassword({
    email: userInfo.email,
    password: fullPassword,
  })

  if (error || !data?.user) {
    const localFail = recordLocalFailure(username)
    let count = localFail.count
    let lock = localFail.lockedUntil

    try {
      const { data: rpcFail } = await supabase.rpc(
        'catat_gagal_login_username',
        { p_username: username }
      )
      if (Array.isArray(rpcFail) && rpcFail[0]) {
        count = rpcFail[0].gagal_count ?? count
        lock = rpcFail[0].terkunci_hingga ?? lock
      }
    } catch {
      // Gunakan fallback localFail
    }

    if (lock && new Date(lock).getTime() > Date.now()) {
      return {
        ok: false,
        error: `Terlalu banyak percobaan gagal. Akun dikunci 15 menit hingga pukul ${formatLockTime(
          lock
        )}.`,
      }
    }

    const remaining = Math.max(1, MAX_ATTEMPTS - count)
    return {
      ok: false,
      error: `Nama pengguna atau kata sandi salah. Periksa lagi. Sisa percobaan: ${remaining} dari ${MAX_ATTEMPTS}.`,
    }
  }

  let profile = null
  let profileError = null

  const { data: rpcProf, error: rpcErr } = await supabase.rpc('get_my_profile')
  if (!rpcErr && Array.isArray(rpcProf) && rpcProf[0]) {
    profile = rpcProf[0]
  } else {
    const res = await supabase
      .from('profiles')
      .select('id, username, nama, email, peran, aktif')
      .eq('id', data.user.id)
      .single()
    profile = res.data
    profileError = res.error || rpcErr
  }

  if (profileError || !profile) {
    await supabase.auth.signOut()
    return {
      ok: false,
      error:
        'Data akun Anda belum lengkap di sistem. Silakan hubungi Manager atau Owner untuk bantuan.',
    }
  }

  if (!profile.aktif) {
    await supabase.auth.signOut()
    return {
      ok: false,
      error: 'Akun ini tidak aktif. Hubungi Manager atau Owner.',
    }
  }

  clearLocalFailure(username)
  try {
    await supabase.rpc('reset_gagal_login_username', { p_username: username })
  } catch {
    // Non-blocking
  }

  const sessionUser = { ...profile, mode: 'supabase' }
  await catatAktivitas(sessionUser, 'login', { metode: 'username_password' })

  return { ok: true, user: sessionUser }
}

export async function getCurrentSessionUser() {
  if (!isSupabaseConfigured) {
    try {
      const raw = sessionStorage.getItem('sinar_batik_local_user')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session?.user) return null

  let profile = null
  const { data: rpcProf, error: rpcErr } = await supabase.rpc('get_my_profile')
  if (!rpcErr && Array.isArray(rpcProf) && rpcProf[0]) {
    profile = rpcProf[0]
  } else {
    const res = await supabase
      .from('profiles')
      .select('id, username, nama, email, peran, aktif')
      .eq('id', session.user.id)
      .single()
    profile = res.data
  }

  if (!profile || !profile.aktif) {
    await supabase.auth.signOut()
    return null
  }

  return { ...profile, mode: 'supabase' }
}

export async function logoutUser(user) {
  if (user) await catatAktivitas(user, 'logout', {})
  sessionStorage.removeItem('sinar_batik_local_user')
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut()
  }
}
