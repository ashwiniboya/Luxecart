import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation } from "@tanstack/react-query"
import { useAuth } from "@/context/AuthContext"
import { updateMe } from "@/services/users"
import TextField from "@/components/auth/TextField"
import { primaryBtn } from "@/components/auth/AuthCard"

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9 ()-]{7,20})?$/, "Enter a valid phone number"),
})

export default function Profile() {
  const { profile, setProfile } = useAuth()
  const [saved, setSaved] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { fullName: profile?.full_name ?? "", phone: profile?.phone ?? "" },
  })

  const mutation = useMutation({
    mutationFn: updateMe,
    onSuccess: (data) => {
      setProfile(data)
      setSaved(true)
    },
  })

  const onSubmit = ({ fullName, phone }) => {
    setSaved(false)
    mutation.mutate({ full_name: fullName, phone: phone || null })
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-4xl">Profile</h1>
      <p className="mt-2 text-stone">Manage your personal information.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-10 space-y-6" noValidate>
        <TextField label="Email" value={profile?.email ?? ""} disabled readOnly />
        <TextField label="Full name" error={errors.fullName?.message} {...register("fullName")} />
        <TextField label="Phone" type="tel" error={errors.phone?.message} {...register("phone")} />

        {mutation.isError && <p className="text-sm text-red-700">{mutation.error.message}</p>}
        {saved && <p className="text-sm text-green-800">Profile saved.</p>}

        <button type="submit" disabled={mutation.isPending} className={`${primaryBtn} sm:w-auto`}>
          {mutation.isPending ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  )
}