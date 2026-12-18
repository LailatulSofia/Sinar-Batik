import { useState } from 'react'
import { CheckCircle2, LogOut, ShoppingBag, Store } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'

export default function KasirHome({ user, onLogout }) {
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#F6F3F6] p-4 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4DDE4] bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#7B2D6B] text-white">
              <Store className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1F1A1F]">
                Tampilan Kasir — Sinar Batik
              </h1>
              <p className="text-sm text-[#5A4B5A]">
                Masuk sebagai {user.nama} ({user.email})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#7B2D6B] px-5 text-base font-semibold text-white hover:bg-[#642357]"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </header>

        <main className="rounded-2xl border border-[#E4DDE4] bg-white p-6">
          <div className="inline-flex items-center gap-2 rounded-lg bg-[#DCF5E5] px-3 py-1.5 text-sm font-medium text-[#0B6B35]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Login Kasir Berhasil</span>
          </div>

          <div className="mt-4 flex items-start gap-3">
            <ShoppingBag className="mt-1 h-6 w-6 shrink-0 text-[#7B2D6B]" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-[#1F1A1F]">
                Tahap 1 Selesai — Siap untuk Tahap 2 (Tampilan Kasir)
              </h2>
              <p className="mt-1 text-base text-[#4A3B4A]">
                Halaman ini menandakan akun Kasir berhasil terverifikasi dan
                diarahkan ke tampilan Kasir. Katalog kain, pemilihan warna/lot,
                keranjang penjualan eceran/grosir/roll, dan pengajuan void akan
                dibangun pada Tahap 2.
              </p>
            </div>
          </div>
        </main>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Keluar dari Akun Kasir?"
        message={`Anda akan keluar dari sesi ${user.nama} dan kembali ke layar pemilihan karyawan.`}
        confirmLabel="Ya, Keluar"
        onConfirm={() => {
          setConfirmOpen(false)
          onLogout()
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
