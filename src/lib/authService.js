import {
  supabase,
  isSupabaseConfigured,
  PIN_PASSWORD_PREFIX,
} from './supabaseClient'

const MAX_ATTEMPTS = 5
const LOCK_DURATION_MS = 15 * 60 * 1000
const LOCK_STORAGE_KEY = 'sinar_batik_pin_locks_v1'

// Data simulasi lokal sesuai docs/data-awa.md (hanya dipakai jika .env Supabase belum diisi)
const LOCAL_EMPLOYEES = [
  {
    id: 'local-hendra',
    nama: 'Pak Hendra',
    email: 'hendra@sinarbatik.app',
    peran: 'admin',
    aktif: true,
    pin: '1234',
  },
  {
    id: 'local-siti',
    nama: 'Bu Siti',
    email: 'siti@sinarbatik.app',
    peran: 'admin',
    aktif: true,
    pin: '2468',
  },
  {
    id: 'local-rina',
    nama: 'Rina',
    email: 'rina@sinarbatik.app',
    peran: 'kasir',
    aktif: true,
    pin: '1111',
  },
  {
    id: 'local-dedi',
    nama: 'Dedi',
    email: 'dedi@sinarbatik.app',
    peran: 'kasir',
    aktif: true,
    pin: '2222',
  },
  {
    id: 'local-agus',
    nama: 'Agus',
    email: 'agus@sinarbatik.app',
    peran: 'kasir',
    aktif: false,
    pin: '3333',
  },
]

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
    // Abaikan jika storage penuh/diblokir
  }
}

export function getLocalLockState(email) {
  const store = readLockStore()
  const entry = store[email]
  if (!entry) return { count: 0, lockedUntil: null }

  if (entry.lockedUntil && new Date(entry.lockedUntil).getTime() <= Date.now()) {
    delete store[email]
    writeLockStore(store)
    return { count: 0, lockedUntil: null }
  }
  return entry
}

function recordLocalFailure(email) {
  const store = readLockStore()
  const current = getLocalLockState(email)
  const nextCount = (current.count || 0) + 1
  const lockedUntil =
    nextCount >= MAX_ATTEMPTS
      ? new Date(Date.now() + LOCK_DURATION_MS).toISOString()
      : null

  store[email] = { count: nextCount, lockedUntil }
  writeLockStore(store)
  return { count: nextCount, lockedUntil }
}

function clearLocalFailure(email) {
  const store = readLockStore()
  if (store[email]) {
    delete store[email]
    writeLockStore(store)
  }
}

export function formatLockTime(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export async function fetchKaryawanList() {
  if (!isSupabaseConfigured) {
    return {
      mode: 'local',
      employees: LOCAL_EMPLOYEES.map(({ pin: _pin, ...emp }) => ({
        ...emp,
        terkunci_hingga: getLocalLockState(emp.email).lockedUntil,
      })),
    }
  }

  const { data, error } = await supabase.rpc('get_daftar_karyawan_login')
  if (error) {
    throw new Error(
      'Gagal memuat daftar karyawan dari Supabase. Pastikan file supabase/schema.sql sudah dijalankan di SQL Editor dan URL/Anon Key di .env sudah benar.'
    )
  }

  return {
    mode: 'supabase',
    employees: (data || []).map((emp) => {
      const localLock = getLocalLockState(emp.email)
      const serverLockValid =
        emp.terkunci_hingga &&
        new Date(emp.terkunci_hingga).getTime() > Date.now()
      return {
        ...emp,
        terkunci_hingga: serverLockValid
          ? emp.terkunci_hingga
          : localLock.lockedUntil,
      }
    }),
  }
}

export async function loginWithPin(employee, pin) {
  if (!employee) {
    return {
      ok: false,
      error: 'Pilih nama karyawan terlebih dahulu sebelum memasukkan PIN.',
    }
  }

  if (!employee.aktif) {
    return {
      ok: false,
      error: `Akun ${employee.nama} sedang nonaktif dan tidak dapat masuk. Hubungi Admin untuk mengaktifkan akun.`,
    }
  }

  const localLock = getLocalLockState(employee.email)
  const activeLockUntil =
    employee.terkunci_hingga &&
    new Date(employee.terkunci_hingga).getTime() > Date.now()
      ? employee.terkunci_hingga
      : localLock.lockedUntil

  if (activeLockUntil && new Date(activeLockUntil).getTime() > Date.now()) {
    return {
      ok: false,
      lockedUntil: activeLockUntil,
      error: `Akun ${employee.nama} terkunci 15 menit karena 5 kali salah PIN. Coba lagi pukul ${formatLockTime(
        activeLockUntil
      )} atau minta Admin mengatur ulang.`,
    }
  }

  if (!/^\d{4,6}$/.test(pin)) {
    return {
      ok: false,
      error: 'PIN harus terdiri dari 4 sampai 6 angka.',
    }
  }

  // Mode simulasi lokal jika .env Supabase belum diisi
  if (!isSupabaseConfigured) {
    const matched = LOCAL_EMPLOYEES.find(
      (u) => u.email === employee.email && u.pin === pin
    )

    if (!matched) {
      const fail = recordLocalFailure(employee.email)
      if (fail.lockedUntil) {
        return {
          ok: false,
          lockedUntil: fail.lockedUntil,
          error: `PIN salah 5 kali. Akun ${employee.nama} dikunci 15 menit hingga pukul ${formatLockTime(
            fail.lockedUntil
          )}. Minta Admin mengatur ulang jika mendesak.`,
        }
      }
      const remaining = MAX_ATTEMPTS - fail.count
      return {
        ok: false,
        remainingAttempts: remaining,
        error: `PIN salah. Sisa ${remaining} percobaan lagi. Periksa kembali PIN Anda.`,
      }
    }

    clearLocalFailure(employee.email)
    const sessionUser = {
      id: matched.id,
      nama: matched.nama,
      email: matched.email,
      peran: matched.peran,
      aktif: matched.aktif,
      mode: 'local',
    }
    sessionStorage.setItem('sinar_batik_local_user', JSON.stringify(sessionUser))
    return { ok: true, user: sessionUser }
  }

  // Mode Supabase Auth: email internal + (awalan rahasia tetap + PIN)
  const password = `${PIN_PASSWORD_PREFIX}${pin}`
  const { data, error } = await supabase.auth.signInWithPassword({
    email: employee.email,
    password,
  })

  if (error || !data?.user) {
    const localFail = recordLocalFailure(employee.email)
    let serverCount = localFail.count
    let serverLock = localFail.lockedUntil

    try {
      const { data: rpcData } = await supabase.rpc('catat_gagal_login', {
        p_email: employee.email,
      })
      if (Array.isArray(rpcData) && rpcData[0]) {
        serverCount = rpcData[0].gagal_count ?? serverCount
        serverLock = rpcData[0].terkunci_hingga ?? serverLock
      }
    } catch {
      // Gunakan fallback localFail
    }

    if (serverLock && new Date(serverLock).getTime() > Date.now()) {
      return {
        ok: false,
        lockedUntil: serverLock,
        error: `PIN salah 5 kali. Akun ${employee.nama} dikunci 15 menit hingga pukul ${formatLockTime(
          serverLock
        )}. Minta Admin mengatur ulang jika mendesak.`,
      }
    }

    const remaining = Math.max(1, MAX_ATTEMPTS - serverCount)
    return {
      ok: false,
      remainingAttempts: remaining,
      error: `PIN salah. Sisa ${remaining} percobaan lagi. Periksa kembali PIN Anda.`,
    }
  }

  // Cek profil aktif terbaru di database
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, nama, email, peran, aktif')
    .eq('id', data.user.id)
    .single()

  if (profileError || !profile) {
    await supabase.auth.signOut()
    return {
      ok: false,
      error:
        'Profil karyawan tidak ditemukan di database. Minta Admin memeriksa tabel profiles di Supabase.',
    }
  }

  if (!profile.aktif) {
    await supabase.auth.signOut()
    return {
      ok: false,
      error: `Akun ${profile.nama} sedang nonaktif dan tidak dapat masuk. Hubungi Admin untuk mengaktifkan akun.`,
    }
  }

  clearLocalFailure(employee.email)
  try {
    await supabase.rpc('reset_gagal_login', { p_email: employee.email })
  } catch {
    // Non-blocking
  }

  return {
    ok: true,
    user: {
      ...profile,
      mode: 'supabase',
    },
  }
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

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, nama, email, peran, aktif')
    .eq('id', session.user.id)
    .single()

  if (!profile || !profile.aktif) {
    await supabase.auth.signOut()
    return null
  }

  return { ...profile, mode: 'supabase' }
}

export async function logoutUser() {
  sessionStorage.removeItem('sinar_batik_local_user')
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut()
  }
}
