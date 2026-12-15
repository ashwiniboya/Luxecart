import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Link, Navigate, useNavigate } from "react-router-dom"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/context/AuthContext"
import AuthCard, { primaryBtn } from "@/components/auth/AuthCard"
import TextField from "@/components/auth/TextField"

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name"),
    email: z.string().email("Enter a valid email address"),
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

export default function Register() {
  // All hooks first, before any return
  const navigate = useNavigate()
  const { session } = useAuth()
  const [serverError, setServerError] = useState("")
  const [sentTo, setSentTo] = useState("")
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async ({ fullName, email, password }) => {
    setServerError("")
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    })
    if (error) {
      setServerError(error.message)
      return
    }
    // If "Confirm email" is off in Supabase, the user is signed in immediately
    if (data.session) {
      navigate("/account/profile", { replace: true })
      return
    }
    setSentTo(email)
  }

  // Already logged in? Go to the profile.
  if (session) return <Navigate to="/account/profile" replace />

  if (sentTo) {
    return (
      <AuthCard
        title="Check your inbox"
        subtitle={`We sent a verification link to ${sentTo}. Open it to activate your account, then log in.`}
        footer={<Link to="/login" className="text-charcoal underline">Go to login</Link>}
      />
    )
  }

  return (
    <AuthCard
      title="Create account"
      subtitle="Join LuxeCart for a more refined way to shop."
      footer={
        <>
          Already registered?{" "}
          <Link to="/login" className="text-charcoal underline">Log in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <TextField label="Full name" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <TextField label="Password" type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
        <TextField label="Confirm password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
        {serverError && <p className="text-sm text-red-700">{serverError}</p>}
        <button type="submit" disabled={isSubmitting} className={primaryBtn}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthCard>
  )
}