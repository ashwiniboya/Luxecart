import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

export default function AdminRoute({ children }) {
  const { session, isAdmin, loading } = useAuth()

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-stone">Loading...</div>
  }
  if (!session) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/" replace />

  return children ?? <Outlet />
}