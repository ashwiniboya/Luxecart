import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { MapPin } from "lucide-react"
import { useAddresses, useAddressMutations } from "@/hooks/useAddresses"
import TextField from "@/components/auth/TextField"

const phoneDigits = (v) => v.replace(/[\s-]/g, "").replace(/^\+91/, "")

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter the full name"),
  phone: z.string().refine((v) => /^[6-9]\d{9}$/.test(phoneDigits(v)), "Enter a valid 10-digit mobile number"),
  line1: z.string().trim().min(3, "Enter the address"),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter the city"),
  state: z.string().trim().min(2, "Enter the state"),
  postal_code: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
  is_default: z.boolean(),
})

const EMPTY = {
  full_name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  is_default: false,
}

function AddressForm({ initial, saving, serverError, onSubmit, onCancel }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: initial })

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 border border-border bg-cream p-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Full name" autoComplete="name" error={errors.full_name?.message} {...register("full_name")} />
        <TextField label="Mobile number" type="tel" autoComplete="tel" error={errors.phone?.message} {...register("phone")} />
        <div className="sm:col-span-2">
          <TextField label="Address line 1" error={errors.line1?.message} {...register("line1")} />
        </div>
        <div className="sm:col-span-2">
          <TextField label="Address line 2 (optional)" error={errors.line2?.message} {...register("line2")} />
        </div>
        <TextField label="City" error={errors.city?.message} {...register("city")} />
        <TextField label="State" error={errors.state?.message} {...register("state")} />
        <TextField label="PIN code" inputMode="numeric" error={errors.postal_code?.message} {...register("postal_code")} />
      </div>

      <label className="flex cursor-pointer items-center gap-3 text-sm text-charcoal">
        <input type="checkbox" {...register("is_default")} className="h-4 w-4 accent-[#b08d57]" />
        Make this my default address
      </label>

      {serverError && <p className="text-sm text-red-700">{serverError}</p>}

      <div className="flex gap-4">
        <button
          type="submit"
          disabled={saving}
          className="bg-charcoal px-8 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save address"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border border-charcoal px-8 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function Addresses() {
  const { data, isPending, isError, refetch } = useAddresses()
  const { create, update, remove, makeDefault } = useAddressMutations()

  const [editing, setEditing] = useState(null) // null, "new", or an address
  const [confirmId, setConfirmId] = useState(null)
  const [formError, setFormError] = useState("")

  const close = () => {
    setEditing(null)
    setFormError("")
  }

  const submit = async (values) => {
    setFormError("")
    const body = { ...values, line2: values.line2 || null, country: "India" }
    try {
      if (editing === "new") await create.mutateAsync(body)
      else await update.mutateAsync({ id: editing.id, body })
      close()
    } catch (err) {
      setFormError(err.message)
    }
  }

  if (isPending) return <p className="py-16 text-center text-stone">Loading...</p>

  if (isError) {
    return (
      <div className="py-16 text-center">
        <p className="text-charcoal">We could not load your addresses.</p>
        <button
          onClick={() => refetch()}
          className="mt-6 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
        >
          Try again
        </button>
      </div>
    )
  }

  const rowError = remove.error?.message || makeDefault.error?.message

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-3xl text-charcoal">Saved addresses</h2>
        {!editing && (
          <button
            onClick={() => setEditing("new")}
            className="bg-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
          >
            Add address
          </button>
        )}
      </div>

      {editing && (
        <AddressForm
          key={editing === "new" ? "new" : editing.id}
          initial={
            editing === "new"
              ? EMPTY
              : { ...EMPTY, ...editing, line2: editing.line2 ?? "" }
          }
          saving={create.isPending || update.isPending}
          serverError={formError}
          onSubmit={submit}
          onCancel={close}
        />
      )}

      {rowError && <p className="text-sm text-red-700">{rowError}</p>}

      {data.length === 0 && !editing ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <MapPin size={36} strokeWidth={1.2} className="text-sand" />
          <p className="font-display text-2xl text-charcoal">No saved addresses</p>
          <p className="text-sm text-stone">Save one here to check out faster next time.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((a) => (
            <li key={a.id} className="border border-border p-5 text-sm text-stone">
              {a.is_default && (
                <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-gold">Default</p>
              )}
              <p className="text-charcoal">{a.full_name}</p>
              <p>{a.line1}</p>
              {a.line2 && <p>{a.line2}</p>}
              <p>{a.city}, {a.state} {a.postal_code}</p>
              <p>{a.country}</p>
              <p>{a.phone}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs uppercase tracking-[0.2em]">
                <button onClick={() => { setEditing(a); setFormError("") }} className="text-charcoal underline underline-offset-4 hover:text-gold">
                  Edit
                </button>
                {!a.is_default && (
                  <button
                    onClick={() => makeDefault.mutate(a.id)}
                    disabled={makeDefault.isPending}
                    className="text-charcoal underline underline-offset-4 hover:text-gold"
                  >
                    Make default
                  </button>
                )}
                {confirmId === a.id ? (
                  <span className="flex items-center gap-3 normal-case tracking-normal">
                    Delete this address?
                    <button
                      onClick={() => remove.mutate(a.id, { onSuccess: () => setConfirmId(null) })}
                      disabled={remove.isPending}
                      className="underline hover:text-gold"
                    >
                      Yes
                    </button>
                    <button onClick={() => setConfirmId(null)} className="underline hover:text-gold">
                      No
                    </button>
                  </span>
                ) : (
                  <button onClick={() => setConfirmId(a.id)} className="text-charcoal underline underline-offset-4 hover:text-gold">
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}