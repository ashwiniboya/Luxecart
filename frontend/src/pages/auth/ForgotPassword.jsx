import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Link } from "react-router-dom"
import { supabase } from "@/lib/supabaseClient"
import AuthCard, { primaryBtn } from "@/components/auth/AuthCard"
import TextField from "@/components/auth/TextField"

const schema = z.object({ email: z.string().email("Enter a valid email address") })

export default function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const [serverError, setServerError] = useState("")
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async ({ email }) => {
    setServerError("")
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) {
      setServerError(error.message)
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <AuthCard
        title="Check your inbox"
        subtitle="If an account exists for that email, we've sent a link to reset your password."
        footer={<Link to="/login" className="text-charcoal underline">Back to sign in</Link>}
      />
    )
  }

  return (
    <AuthCard
      title="Forgot password"
      subtitle="Enter your email and we'll send you a reset link."
      footer={<Link to="/login" className="text-charcoal underline">Back to sign in</Link>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        {serverError && <p className="text-sm text-red-700">{serverError}</p>}
        <button type="submit" disabled={isSubmitting} className={primaryBtn}>
          {isSubmitting ? "Sending..." : "Send reset link"}
        </button>
      </form>
    </AuthCard>
  )
}