import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { getCurrentSessionUser, logoutUser } from './lib/authService'
import LoginPage from './pages/LoginPage'
import AdminHome from './pages/AdminHome'
import KasirHome from './pages/KasirHome'

export default function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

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

  const handleLogout = async () => {
    await logoutUser()
    setUser(null)
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F3F6] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E4DDE4] bg-white px-6 py-4 text-base font-medium text-[#1F1A1F]">
          <Loader2
            className="h-5 w-5 animate-spin text-[#7B2D6B]"
            aria-hidden="true"
          />
          <span>Memeriksa sesi masuk...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LoginPage onLoginSuccess={setUser} />
  }

  if (user.peran === 'admin') {
    return <AdminHome user={user} onLogout={handleLogout} />
  }

  return <KasirHome user={user} onLogout={handleLogout} />
}
