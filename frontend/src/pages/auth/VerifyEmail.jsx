import { Link } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"
import PageLoader from "@/components/layout/PageLoader"
import AuthCard from "@/components/auth/AuthCard"

export default function VerifyEmail() {
  const { session, loading } = useAuth()
  if (loading) return <PageLoader />

  if (session) {
    return (
      <AuthCard
        title="Email verified"
        subtitle="Your account is active. Welcome to LuxeCart."
        footer={<Link to="/shop" className="text-charcoal underline">Start shopping</Link>}
      />
    )
  }
  return (
    <AuthCard
      title="Verify your email"
      subtitle="Open the link we emailed you to activate your account. Once verified, you can sign in."
      footer={<Link to="/login" className="text-charcoal underline">Go to sign in</Link>}
    />
  )
}