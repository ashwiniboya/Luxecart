import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Link, useNavigate } from "react-router-dom"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/context/AuthContext"
import PageLoader from "@/components/layout/PageLoader"
import AuthCard, { primaryBtn } from "@/components/auth/AuthCard"
import TextField from "@/components/auth/TextField"

const schema = z
  .object({
    password: z
      .string()
      .min(8, "At least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

export default function ResetPassword() {
  const navigate = useNavigate()
  const { session, loading } = useAuth()
  const [serverError, setServerError] = useState("")
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async ({ password }) => {
    setServerError("")
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setServerError(error.message)
      return
    }
    navigate("/account/profile", { replace: true })
  }

  if (loading) return <PageLoader />

  // The email link signs the user in temporarily. No session means the link is invalid or expired.
  if (!session) {
    return (
      <AuthCard
        title="Link expired"
        subtitle="This reset link is invalid or has expired. Request a new one."
        footer={<Link to="/forgot-password" className="text-charcoal underline">Request a new link</Link>}
      />
    )
  }

  return (
    <AuthCard title="Reset password" subtitle="Choose a new password for your account.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <TextField label="New password" type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
        <TextField label="Confirm password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
        {serverError && <p className="text-sm text-red-700">{serverError}</p>}
        <button type="submit" disabled={isSubmitting} className={primaryBtn}>
          {isSubmitting ? "Saving..." : "Update password"}
        </button>
      </form>
    </AuthCard>
  )
}