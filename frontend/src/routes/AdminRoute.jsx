import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"
import PageLoader from "@/components/layout/PageLoader"

export default function AdminRoute() {
  const { session, isAdmin, loading } = useAuth()

  if (loading) return <PageLoader />
  if (!session) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}