import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/context/AuthContext"
import AuthCard, { primaryBtn } from "@/components/auth/AuthCard"
import TextField from "@/components/auth/TextField"

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
})

export default function Login() {
  // All hooks first, before any return
  const navigate = useNavigate()
  const location = useLocation()
  const { session } = useAuth()
  const [serverError, setServerError] = useState("")
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const notice = location.state?.message

  const onSubmit = async (values) => {
    setServerError("")
    const { error } = await supabase.auth.signInWithPassword(values)
    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes("not confirmed")) {
        setServerError("Please verify your email first. Check your inbox for the confirmation link.")
      } else if (msg.includes("invalid login")) {
        setServerError("Incorrect email or password. If you are new, please register first.")
      } else {
        setServerError(error.message)
      }
      return
    }
    // Your flow: after login, always go to the profile first
    navigate("/account/profile", { replace: true })
  }

  // Already logged in? Go to the profile.
  if (session) return <Navigate to="/account/profile" replace />

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to your account."
      footer={
        <>
          New to LuxeCart?{" "}
          <Link to="/register" className="text-charcoal underline">Register first</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {notice && (
          <p className="rounded-sm border border-gold/40 bg-cream px-3 py-2 text-sm text-charcoal">
            {notice}
          </p>
        )}
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <TextField label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
        {serverError && <p className="text-sm text-red-700">{serverError}</p>}
        <button type="submit" disabled={isSubmitting} className={primaryBtn}>
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
        <Link to="/forgot-password" className="block text-center text-sm text-stone hover:text-charcoal">
          Forgot your password?
        </Link>
      </form>
    </AuthCard>
  )
}