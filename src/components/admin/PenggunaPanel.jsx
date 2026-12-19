import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle, Ban, CheckCircle2, KeyRound, UserPlus, Users, Search,
  ShieldCheck, UserRound, Clock3, ChevronDown, X,
} from 'lucide-react'
import {
  fetchUsersForManagement, resetSandiKaryawan, tambahKaryawan, ubahStatusKaryawan,
} from '../../lib/adminService'
import { ROLE_LABELS } from '../../lib/roleConfig'
import ConfirmDialog from '../ConfirmDialog'

const dateTime = (value) => value ? new Date(value).toLocaleString('id-ID', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) : 'Belum pernah login'

export default function PenggunaPanel({ actor }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('semua')
  const [statusFilter, setStatusFilter] = useState('semua')
  const [nama, setNama] = useState('')
  const [username, setUsername] = useState('')
  const [peran, setPeran] = useState('kasir')
  const [sandi, setSandi] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resetTarget, setResetTarget] = useState(null)
  const [sandiBaru, setSandiBaru] = useState('')
  const [statusTarget, setStatusTarget] = useState(null)

  const loadUsers = async () => {
    setLoading(true); setErrorMsg('')
    try {
      const data = await fetchUsersForManagement()
      setUsers(actor.peran === 'owner' ? data : data.filter((u) => u.peran !== 'owner'))
    } catch (err) { setErrorMsg(err.message || 'Gagal memuat data karyawan.') }
    finally { setLoading(false) }
  }
  useEffect(() => { loadUsers() }, [])

  const filtered = useMemo(() => users.filter((u) => {
    const text = `${u.nama} ${u.username} ${u.email||''}`.toLowerCase()
    return (!query || text.includes(query.toLowerCase())) &&
      (roleFilter === 'semua' || u.peran === roleFilter) &&
      (statusFilter === 'semua' || (statusFilter === 'aktif' ? u.aktif : !u.aktif))
  }), [users, query, roleFilter, statusFilter])
  const activeCount = users.filter((u) => u.aktif).length
  const adminCount = users.filter((u) => ['owner','manager','admin_gudang'].includes(u.peran)).length
  const cashierCount = users.filter((u) => u.peran === 'kasir').length

  const handleTambah = async (e) => {
    e.preventDefault(); if (submitting) return
    setErrorMsg(''); setSuccessMsg(''); setSubmitting(true)
    try {
      await tambahKaryawan({ actor, nama, username, peran, sandi })
      setSuccessMsg(`Akun ${nama} berhasil dibuat.`)
      setNama(''); setUsername(''); setPeran('kasir'); setSandi(''); setShowForm(false)
      await loadUsers()
    } catch (err) { setErrorMsg(err.message) }
    finally { setSubmitting(false) }
  }
  const handleConfirmReset = async (e) => {
    e.preventDefault(); if (!resetTarget) return
    setErrorMsg(''); setSuccessMsg('')
    try {
      await resetSandiKaryawan({ actor, targetUser: resetTarget, sandiBaru })
      setSuccessMsg(`Kata sandi ${resetTarget.nama} berhasil diatur ulang.`)
      setResetTarget(null); setSandiBaru('')
    } catch (err) { setErrorMsg(err.message) }
  }
  const handleConfirmToggleStatus = async () => {
    if (!statusTarget) return
    const nextAktif = !statusTarget.aktif
    try {
      await ubahStatusKaryawan({ actor, targetUser: statusTarget, aktif: nextAktif })
      setSuccessMsg(`Akun ${statusTarget.nama} berhasil ${nextAktif ? 'diaktifkan' : 'dinonaktifkan'}.`)
      setStatusTarget(null); await loadUsers()
    } catch (err) { setErrorMsg(err.message); setStatusTarget(null) }
  }

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-[#1B263B]">Pengguna</h1><p className="mt-1 text-sm text-[#64748B]">Kelola akun karyawan, hak akses, dan keamanan aplikasi.</p></div>
      <button onClick={() => setShowForm((v)=>!v)} className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#7A2D70] px-5 text-sm font-semibold text-white hover:bg-[#64245C]"><UserPlus className="h-4 w-4"/>{showForm?'Tutup Form':'Tambah Karyawan'}</button>
    </div>
    {errorMsg && <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#F3B8B2] bg-[#FDE4E1] p-3 text-sm text-[#B3261E]"><AlertCircle className="h-4 w-4"/>{errorMsg}</div>}
    {successMsg && <div role="status" className="flex items-center gap-2 rounded-xl bg-[#DCF5E5] p-3 text-sm text-[#0B6B35]"><CheckCircle2 className="h-4 w-4"/>{successMsg}</div>}

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[{label:'Total akun',value:users.length,desc:'Seluruh akun terdaftar',Icon:Users},{label:'Akun aktif',value:activeCount,desc:'Dapat mengakses aplikasi',Icon:ShieldCheck},{label:'Admin & pengelola',value:adminCount,desc:'Owner, manager, gudang',Icon:UserRound},{label:'Kasir',value:cashierCount,desc:'Akun petugas penjualan',Icon:Users}].map((card)=> <div key={card.label} className="rounded-2xl border border-[#E6DFE4] bg-white p-4"><div className="flex items-center justify-between"><span className="text-sm text-[#64748B]">{card.label}</span><card.Icon className="h-5 w-5 text-[#7A2D70]"/></div><p className="mt-2 text-3xl font-bold text-[#1B263B]">{card.value}</p><p className="mt-1 text-xs text-[#64748B]">{card.desc}</p></div>)}
    </div>

    {showForm && <form onSubmit={handleTambah} className="rounded-2xl border border-[#E6DFE4] bg-white p-5 space-y-4">
      <div className="flex items-center justify-between"><div><h2 className="font-bold text-[#1B263B]">Buat akun karyawan</h2><p className="text-xs text-[#64748B]">Akun langsung dapat digunakan setelah berhasil dibuat.</p></div><button type="button" onClick={()=>setShowForm(false)} className="rounded-lg p-2 hover:bg-[#F6F3F6]"><X className="h-4 w-4"/></button></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm font-semibold">Nama lengkap<input required value={nama} onChange={(e)=>setNama(e.target.value)} placeholder="Nama karyawan" className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E4DDE4] bg-[#FAF8FA] px-3 font-normal"/></label>
        <label className="text-sm font-semibold">Nama pengguna<input required value={username} onChange={(e)=>setUsername(e.target.value)} placeholder="nama.pengguna" className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E4DDE4] bg-[#FAF8FA] px-3 font-normal"/></label>
        <label className="text-sm font-semibold">Peran<select value={peran} onChange={(e)=>setPeran(e.target.value)} className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E4DDE4] bg-[#FAF8FA] px-3 font-normal">{actor.peran==='owner'&&<option value="owner">Owner</option>}<option value="manager">Manager</option><option value="admin_gudang">Admin Gudang</option><option value="kasir">Kasir</option></select></label>
        <label className="text-sm font-semibold">PIN / kata sandi (6 angka)<input required inputMode="numeric" maxLength={6} value={sandi} onChange={(e)=>setSandi(e.target.value.replace(/\D/g,''))} placeholder="••••••" className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E4DDE4] bg-[#FAF8FA] px-3 font-normal"/></label>
      </div>
      <div className="flex justify-end"><button disabled={submitting} className="min-h-[44px] rounded-xl bg-[#1B263B] px-5 text-sm font-semibold text-white disabled:opacity-50">{submitting?'Menyimpan...':'Simpan Akun'}</button></div>
    </form>}

    <section className="overflow-hidden rounded-2xl border border-[#E6DFE4] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEE8EE] p-4">
        <div><h2 className="font-bold text-[#1B263B]">Daftar pengguna</h2><p className="text-xs text-[#64748B]">{filtered.length} dari {users.length} akun ditampilkan</p></div>
        <div className="flex flex-wrap gap-2">
          <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Cari nama / username" className="h-10 w-56 rounded-lg border border-[#E4DDE4] pl-9 pr-3 text-sm"/></div>
          <select value={roleFilter} onChange={(e)=>setRoleFilter(e.target.value)} className="h-10 rounded-lg border border-[#E4DDE4] px-3 text-sm"><option value="semua">Semua peran</option><option value="owner">Owner</option><option value="manager">Manager</option><option value="admin_gudang">Admin Gudang</option><option value="kasir">Kasir</option></select>
          <select value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="h-10 rounded-lg border border-[#E4DDE4] px-3 text-sm"><option value="semua">Semua status</option><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select>
        </div>
      </div>
      {loading ? <div className="space-y-2 p-5"><div className="h-10 animate-pulse rounded bg-[#F6F3F6]"/><div className="h-10 animate-pulse rounded bg-[#F6F3F6]"/></div> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#F6F3F6] text-xs uppercase tracking-wide text-[#64748B]"><tr><th className="px-4 py-3">Nama karyawan</th><th className="px-4 py-3">Peran</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Login terakhir</th><th className="px-4 py-3 text-right">Tindakan</th></tr></thead><tbody className="divide-y divide-[#EEE8EE]">{filtered.map((u)=><tr key={u.id} className="hover:bg-[#FCFAFC]"><td className="px-4 py-3"><p className="font-semibold text-[#1B263B]">{u.nama}</p><p className="text-xs text-[#64748B]">{u.username}</p></td><td className="px-4 py-3">{ROLE_LABELS[u.peran]||u.peran}</td><td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${u.aktif?'bg-[#DCF5E5] text-[#0B6B35]':'bg-[#FDE4E1] text-[#B3261E]'}`}>{u.aktif?'Aktif':'Nonaktif'}</span></td><td className="px-4 py-3 text-xs text-[#64748B]">{dateTime(u.last_login_at)}</td><td className="px-4 py-3"><div className="flex justify-end gap-2"><button onClick={()=>{setResetTarget(u);setSandiBaru('')}} className="min-h-9 rounded-lg border border-[#E4DDE4] px-3 text-xs font-semibold text-[#7A2D70] hover:bg-[#F8F1F7]"><KeyRound className="mr-1 inline h-3.5 w-3.5"/>Atur PIN</button>{u.id!==actor.id&&<button onClick={()=>setStatusTarget(u)} className={`min-h-9 rounded-lg border px-3 text-xs font-semibold ${u.aktif?'border-[#F3B8B2] text-[#B3261E] hover:bg-[#FFF5F4]':'border-[#B9E8CC] text-[#0B6B35] hover:bg-[#F1FBF4]'}`}>{u.aktif?'Nonaktifkan':'Aktifkan'}</button>}</div></td></tr>)}</tbody></table>{filtered.length===0&&<p className="p-8 text-center text-sm text-[#64748B]">Tidak ada pengguna yang sesuai dengan pencarian.</p>}</div>}
    </section>

    {resetTarget&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true"><form onSubmit={handleConfirmReset} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"><h3 className="text-lg font-bold text-[#1B263B]">Atur PIN — {resetTarget.nama}</h3><label className="block text-sm font-semibold">PIN baru (6 angka)<input required inputMode="numeric" maxLength={6} value={sandiBaru} onChange={(e)=>setSandiBaru(e.target.value.replace(/\D/g,''))} className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E4DDE4] px-3"/></label><div className="flex justify-end gap-2"><button type="button" onClick={()=>setResetTarget(null)} className="rounded-xl border px-4 py-2 text-sm">Batal</button><button className="rounded-xl bg-[#7A2D70] px-4 py-2 text-sm font-semibold text-white">Simpan PIN</button></div></form></div>}
    <ConfirmDialog open={Boolean(statusTarget)} title={statusTarget?.aktif?`Nonaktifkan akun ${statusTarget?.nama}?`:`Aktifkan akun ${statusTarget?.nama}?`} message={statusTarget?.aktif?'Akun tidak dapat masuk sampai diaktifkan kembali. Riwayat tetap disimpan.':'Akun dapat kembali menggunakan aplikasi.'} confirmLabel={statusTarget?.aktif?'Ya, nonaktifkan':'Ya, aktifkan'} onConfirm={handleConfirmToggleStatus} onCancel={()=>setStatusTarget(null)}/>
  </div>
}
