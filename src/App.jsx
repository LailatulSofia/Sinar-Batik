import { useEffect, useState } from 'react'
import { ArrowLeft, Loader2, ShieldAlert } from 'lucide-react'
import { getCurrentSessionUser, logoutUser } from './lib/authService'
import {
  canAccessRoute,
  getDefaultRouteForRole,
  ROLE_LABELS,
} from './lib/roleConfig'
import LoginPage from './pages/LoginPage'
import AdminHome from './pages/AdminHome'
import KasirHome from './pages/KasirHome'

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim()
  return raw || ''
}

export default function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [route, setRoute] = useState(parseHashRoute)

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    let active = true
    getCurrentSessionUser()
      .then((sessionUser) => {
        if (active) setUser(sessionUser)
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })
    return () => {
      active = false
    }
  }, [])

  const navigate = (nextRoute) => {
    window.location.hash = `#/${nextRoute}`
    setRoute(nextRoute)
  }

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser)
    const defaultRoute = getDefaultRouteForRole(loggedInUser.peran)
    navigate(defaultRoute)
  }

  const handleLogout = async () => {
    await logoutUser(user)
    setUser(null)
    window.location.hash = ''
    setRoute('')
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E6DFD3] bg-white px-6 py-4 text-base font-medium text-[#1B263B]">
          <Loader2
            className="h-5 w-5 animate-spin text-[#1B263B]"
            aria-hidden="true"
          />
          <span>Memeriksa sesi masuk...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />
  }

  const activeRoute = route || getDefaultRouteForRole(user.peran)

  // Jika alamat URL yang dibuka tidak diizinkan untuk peran ini
  if (!canAccessRoute(user.peran, activeRoute)) {
    const fallbackRoute = getDefaultRouteForRole(user.peran)
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E6DFD3] bg-white p-6 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDE4E1] text-[#B3261E]">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#1B263B]">
            Anda tidak punya akses ke halaman ini
          </h1>
          <p className="text-sm text-[#4E5968]">
            Peran Anda saat ini adalah{' '}
            <span className="font-semibold text-[#1B263B]">
              {ROLE_LABELS[user.peran] || user.peran}
            </span>
            . Gunakan menu yang tersedia untuk peran Anda.
          </p>
          <button
            type="button"
            onClick={() => navigate(fallbackRoute)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B263B] px-5 text-base font-semibold text-white hover:bg-[#263552]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Kembali ke Halaman Utama</span>
          </button>
        </div>
      </div>
    )
  }

  if (activeRoute === 'kasir') {
    return (
      <KasirHome
        user={user}
        onLogout={handleLogout}
        onBackToAdmin={
          user.peran === 'owner' || user.peran === 'manager'
            ? () => navigate('beranda')
            : undefined
        }
      />
    )
  }

  return (
    <AdminHome
      user={user}
      activeRoute={activeRoute}
      onNavigate={navigate}
      onLogout={handleLogout}
    />
  )
}
