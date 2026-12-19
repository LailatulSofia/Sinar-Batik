import { useState } from 'react'
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Store,
  User,
} from 'lucide-react'
import { loginWithUsernamePassword } from '../lib/authService'

function SubtleBatikPattern() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="kawung-motif"
          width="64"
          height="64"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="32"
            cy="32"
            r="14"
            fill="none"
            stroke="#D4AF6A"
            strokeWidth="1.2"
          />
          <circle
            cx="0"
            cy="0"
            r="14"
            fill="none"
            stroke="#D4AF6A"
            strokeWidth="1.2"
          />
          <circle
            cx="64"
            cy="0"
            r="14"
            fill="none"
            stroke="#D4AF6A"
            strokeWidth="1.2"
          />
          <circle
            cx="0"
            cy="64"
            r="14"
            fill="none"
            stroke="#D4AF6A"
            strokeWidth="1.2"
          />
          <circle
            cx="64"
            cy="64"
            r="14"
            fill="none"
            stroke="#D4AF6A"
            strokeWidth="1.2"
          />
          <circle cx="32" cy="32" r="2.5" fill="#D4AF6A" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#kawung-motif)" />
    </svg>
  )
}

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setErrorMsg('')
    try {
      const result = await loginWithUsernamePassword(username, password)
      if (!result.ok) {
        setErrorMsg(result.error)
        return
      }
      onLoginSuccess(result.user)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen w-full overflow-x-hidden bg-[#FAF7F2] md:grid-cols-12">
      {/* Bagian Kiri: Identitas Sinar Batik & Visual Tekstil */}
      <aside className="relative flex flex-col justify-between overflow-hidden bg-[#1B263B] px-6 py-8 text-[#FAF7F2] md:col-span-5 md:px-10 md:py-12 lg:col-span-6 lg:px-14">
        <SubtleBatikPattern />

        {/* Logo & Nama Toko */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#C59B5F]/40 bg-[#24334E] text-[#E5C687]">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight text-white">
              Sinar Batik
            </p>
            <p className="text-sm text-[#CBD5E1]">
              Toko Kain &amp; Tekstil Ritel
            </p>
          </div>
        </div>

        {/* Tagline & Visual Swatch Kain */}
        <div className="relative z-10 my-8 space-y-6 md:my-0">
          <div className="h-1 w-14 rounded-full bg-[#B85D3B]" />
          <h2 className="text-2xl font-bold leading-snug text-white lg:text-3xl">
            Sistem Kasir &amp; Pengelolaan Stok Kain Terpadu
          </h2>
          <p className="max-w-md text-base leading-relaxed text-[#D8E0EB]">
            Dirancang untuk transaksi meteran, grosir, dan roll secara akurat
            dengan pemantauan warna, lot, dan ketersediaan rak.
          </p>

          {/* Komposisi Palet Kain Tekstil */}
          <div className="hidden items-center gap-3 pt-2 sm:flex">
            <div className="h-10 w-10 rounded-lg border border-white/15 bg-[#7A4B2A]" />
            <div className="h-10 w-10 rounded-lg border border-white/15 bg-[#2E3F6F]" />
            <div className="h-10 w-10 rounded-lg border border-white/15 bg-[#B85D3B]" />
            <div className="h-10 w-10 rounded-lg border border-white/15 bg-[#E6D9C3]" />
            <span className="pl-1 text-sm text-[#CBD5E1]">
              Akurasi Lot &amp; Meteran
            </span>
          </div>
        </div>

        {/* Keterangan Bawah Panel Kiri */}
        <div className="relative z-10 hidden border-t border-white/10 pt-5 text-sm text-[#CBD5E1] md:block">
          Akses terbatas untuk karyawan Sinar Batik yang terdaftar.
        </div>
      </aside>

      {/* Bagian Kanan: Form Login */}
      <main className="flex flex-col justify-between bg-[#FAF7F2] px-6 py-8 md:col-span-7 md:px-12 md:py-12 lg:col-span-6 lg:px-16">
        <div className="hidden md:block" />

        <div className="mx-auto w-full max-w-md">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#1B263B] sm:text-3xl">
              Selamat Datang
            </h1>
            <p className="text-base leading-relaxed text-[#4E5968]">
              Silakan masuk untuk melanjutkan ke sistem kasir Sinar Batik.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-[#E5A9A3] bg-[#FDE4E1] p-4 text-sm text-[#B3261E]"
              >
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                <p className="font-medium leading-relaxed">{errorMsg}</p>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-base font-semibold text-[#1B263B]"
              >
                Nama Pengguna
              </label>
              <div className="relative mt-2">
                <User
                  className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    if (errorMsg) setErrorMsg('')
                  }}
                  placeholder="Masukkan nama pengguna"
                  className="min-h-[52px] w-full rounded-xl border border-[#D9D2C5] bg-white pr-4 pl-12 text-base text-[#1B263B] placeholder:text-[#8A94A6] transition focus:border-[#1B263B] focus:ring-2 focus:ring-[#1B263B]/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-base font-semibold text-[#1B263B]"
              >
                Kata Sandi
              </label>
              <div className="mt-2 flex items-stretch gap-2">
                <div className="relative flex-1">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (errorMsg) setErrorMsg('')
                    }}
                    placeholder="Masukkan kata sandi"
                    className="min-h-[52px] w-full rounded-xl border border-[#D9D2C5] bg-white pr-4 pl-12 text-base text-[#1B263B] placeholder:text-[#8A94A6] transition focus:border-[#1B263B] focus:ring-2 focus:ring-[#1B263B]/15 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex min-h-[52px] shrink-0 items-center gap-2 rounded-xl border border-[#D9D2C5] bg-white px-4 text-sm font-medium text-[#1B263B] transition hover:bg-[#F3EFE6] active:scale-[0.98]"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                      <span>Sembunyikan</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Tampilkan</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#1B263B] px-6 text-base font-semibold text-white shadow-xs transition hover:bg-[#263552] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2
                    className="h-5 w-5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Memeriksa...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  <span>Masuk</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <footer className="mt-10 border-t border-[#E6DFD3] pt-4 text-center text-sm text-[#64748B] md:text-left">
          Sinar Batik &bull; Sistem Point of Sale &amp; Inventori Kain
        </footer>
      </main>
    </div>
  )
}
