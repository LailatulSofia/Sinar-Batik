import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  Lock,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Store,
  UserCheck,
} from 'lucide-react'
import PinKeypad from '../components/PinKeypad'
import {
  fetchKaryawanList,
  formatLockTime,
  loginWithPin,
} from '../lib/authService'

export default function LoginPage({ onLoginSuccess }) {
  const [employees, setEmployees] = useState([])
  const [mode, setMode] = useState('supabase')
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState('')

  const [selectedId, setSelectedId] = useState('')
  const [pin, setPin] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const loadEmployees = async () => {
    setLoadingList(true)
    setListError('')
    try {
      const result = await fetchKaryawanList()
      setMode(result.mode)
      setEmployees(result.employees)
      if (result.employees.length > 0 && !selectedId) {
        const firstActive = result.employees.find((e) => e.aktif)
        setSelectedId((firstActive || result.employees[0]).id)
      }
    } catch (err) {
      setListError(
        err.message ||
          'Gagal memuat daftar karyawan. Periksa koneksi internet dan konfigurasi Supabase.'
      )
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    loadEmployees()
  }, [])

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedId) || null,
    [employees, selectedId]
  )

  const isSelectedLocked = useMemo(() => {
    if (!selectedEmployee?.terkunci_hingga) return false
    return new Date(selectedEmployee.terkunci_hingga).getTime() > Date.now()
  }, [selectedEmployee])

  const handleSelectEmployee = (emp) => {
    setSelectedId(emp.id)
    setPin('')
    if (!emp.aktif) {
      setErrorMsg(
        `Akun ${emp.nama} berstatus nonaktif. Pilih karyawan lain atau minta Admin mengaktifkan akun ini.`
      )
    } else if (
      emp.terkunci_hingga &&
      new Date(emp.terkunci_hingga).getTime() > Date.now()
    ) {
      setErrorMsg(
        `Akun ${emp.nama} sedang dikunci hingga pukul ${formatLockTime(
          emp.terkunci_hingga
        )} karena 5 kali salah PIN.`
      )
    } else {
      setErrorMsg('')
    }
  }

  const handleDigit = (digit) => {
    if (pin.length >= 6 || submitting) return
    setPin((prev) => prev + digit)
    if (errorMsg) setErrorMsg('')
  }

  const handleBackspace = () => {
    if (submitting) return
    setPin((prev) => prev.slice(0, -1))
  }

  const handleClear = () => {
    if (submitting) return
    setPin('')
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!selectedEmployee || submitting) return

    setSubmitting(true)
    setErrorMsg('')
    try {
      const result = await loginWithPin(selectedEmployee, pin)
      if (!result.ok) {
        setErrorMsg(result.error)
        setPin('')
        if (result.lockedUntil) {
          setEmployees((prev) =>
            prev.map((emp) =>
              emp.id === selectedEmployee.id
                ? { ...emp, terkunci_hingga: result.lockedUntil }
                : emp
            )
          )
        }
        return
      }
      onLoginSuccess(result.user)
    } finally {
      setSubmitting(false)
    }
  }

  // Dukungan keyboard fisik (0-9, Backspace, Enter)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (loadingList || !selectedEmployee) return
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault()
        handleDigit(e.key)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        handleBackspace()
      } else if (e.key === 'Enter' && pin.length >= 4) {
        e.preventDefault()
        handleSubmit()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const canSubmit =
    Boolean(selectedEmployee) &&
    selectedEmployee.aktif &&
    !isSelectedLocked &&
    pin.length >= 4 &&
    pin.length <= 6 &&
    !submitting

  return (
    <div className="min-h-screen bg-[#F6F3F6] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header Toko */}
        <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4DDE4] bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#7B2D6B] text-white">
              <Store className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1F1A1F]">Sinar Batik</h1>
              <p className="text-sm text-[#5A4B5A]">
                Masuk ke Sistem Kasir &amp; Admin Toko Kain
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium ${
              mode === 'supabase'
                ? 'bg-[#DCF5E5] text-[#0B6B35]'
                : 'bg-[#FFEFD0] text-[#7A4300]'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {mode === 'supabase'
                ? 'Terhubung ke Supabase'
                : 'Mode Simulasi Lokal (.env belum diisi)'}
            </span>
          </div>
        </header>

        {/* Konten Utama: Pilih Karyawan + Papan PIN */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Pilih Nama Karyawan */}
          <section className="rounded-2xl border border-[#E4DDE4] bg-white p-5 lg:col-span-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1A1F]">
                  1. Pilih Nama Karyawan
                </h2>
                <p className="text-sm text-[#5A4B5A]">
                  Ketuk nama Anda untuk mulai memasukkan PIN.
                </p>
              </div>
              <button
                type="button"
                onClick={loadEmployees}
                disabled={loadingList}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E4DDE4] bg-white px-3.5 text-sm font-medium text-[#1F1A1F] hover:bg-[#F6F3F6] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingList ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Muat Ulang</span>
              </button>
            </div>

            {listError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-3 rounded-xl border border-[#F3B8B2] bg-[#FDE4E1] p-4 text-sm text-[#B3261E]"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Gagal Memuat Karyawan</p>
                  <p className="mt-1">{listError}</p>
                </div>
              </div>
            )}

            {loadingList ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-16 animate-pulse rounded-xl border border-[#E4DDE4] bg-[#F6F3F6]"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {employees.map((emp) => {
                  const isSelected = emp.id === selectedId
                  const locked =
                    emp.terkunci_hingga &&
                    new Date(emp.terkunci_hingga).getTime() > Date.now()

                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => handleSelectEmployee(emp)}
                      className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-[#7B2D6B] bg-[#FAF4F9] ring-2 ring-[#7B2D6B]/20'
                          : 'border-[#E4DDE4] bg-white hover:bg-[#F6F3F6]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <UserCheck
                            className={`h-5 w-5 shrink-0 ${
                              isSelected ? 'text-[#7B2D6B]' : 'text-[#5A4B5A]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate text-base font-semibold text-[#1F1A1F]">
                            {emp.nama}
                          </span>
                        </div>
                        <p className="mt-0.5 pl-7 text-sm text-[#5A4B5A]">
                          {emp.peran === 'admin' ? 'Admin Toko' : 'Kasir'}
                        </p>
                      </div>

                      {/* Status selalu warna + ikon + teks */}
                      {!emp.aktif ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#FDE4E1] px-3 py-1.5 text-sm font-medium text-[#B3261E]">
                          <Ban className="h-4 w-4" aria-hidden="true" />
                          <span>Nonaktif</span>
                        </span>
                      ) : locked ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#FFEFD0] px-3 py-1.5 text-sm font-medium text-[#7A4300]">
                          <Lock className="h-4 w-4" aria-hidden="true" />
                          <span>Terkunci</span>
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#DCF5E5] px-3 py-1.5 text-sm font-medium text-[#0B6B35]">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Aktif</span>
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          {/* Kolom Kanan: Papan Angka PIN */}
          <section className="rounded-2xl border border-[#E4DDE4] bg-white p-5 lg:col-span-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound
                    className="h-5 w-5 text-[#7B2D6B]"
                    aria-hidden="true"
                  />
                  <h2 className="text-lg font-semibold text-[#1F1A1F]">
                    2. Masukkan PIN (4-6 Angka)
                  </h2>
                </div>
                <p className="mt-1 text-sm text-[#5A4B5A]">
                  {selectedEmployee ? (
                    <>
                      Masuk sebagai{' '}
                      <span className="font-semibold text-[#1F1A1F]">
                        {selectedEmployee.nama}
                      </span>{' '}
                      ({selectedEmployee.peran === 'admin' ? 'Admin' : 'Kasir'})
                    </>
                  ) : (
                    'Pilih nama karyawan di sebelah kiri terlebih dahulu.'
                  )}
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-[#F3B8B2] bg-[#FDE4E1] p-4 text-sm text-[#B3261E]"
                >
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <p className="font-medium leading-relaxed">{errorMsg}</p>
                </div>
              )}

              <PinKeypad
                pin={pin}
                onDigit={handleDigit}
                onBackspace={handleBackspace}
                onClear={handleClear}
                disabled={
                  !selectedEmployee ||
                  !selectedEmployee.aktif ||
                  isSelectedLocked ||
                  submitting
                }
              />

              {/* Satu tombol utama per layar */}
              <button
                type="submit"
                disabled={!canSubmit}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#7B2D6B] px-6 text-base font-semibold text-white transition hover:bg-[#642357] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LogIn className="h-5 w-5" aria-hidden="true" />
                <span>{submitting ? 'Memeriksa PIN...' : 'Masuk'}</span>
              </button>

              <div className="flex items-center justify-center gap-2 rounded-xl bg-[#F6F3F6] px-4 py-3 text-sm text-[#4A3B4A]">
                <HelpCircle
                  className="h-4 w-4 shrink-0 text-[#7B2D6B]"
                  aria-hidden="true"
                />
                <span>Lupa PIN? Minta Admin mengatur ulang</span>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  )
}
