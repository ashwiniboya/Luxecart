import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

const schema = z.object({ email: z.string().email("Enter a valid email address") })

export default function Newsletter() {
  const [done, setDone] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) })

  return (
    <section className="mx-auto max-w-3xl px-6 py-20 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-gold">Newsletter</p>
      <h2 className="mt-2 font-display text-4xl text-charcoal">Stay in the know</h2>
      <p className="mt-3 text-sm text-stone">New arrivals and private offers, a few times a season.</p>

      {done ? (
        <p className="mt-8 text-charcoal">Thank you. You are on the list.</p>
      ) : (
        <form onSubmit={handleSubmit(() => setDone(true))} noValidate className="mt-8">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              placeholder="Your email address"
              aria-label="Email address"
              {...register("email")}
              className="w-full border border-border bg-ivory px-4 py-3 text-sm outline-none focus:border-gold"
            />
            <button
              type="submit"
              className="bg-charcoal px-8 py-3 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold"
            >
              Subscribe
            </button>
          </div>
          {errors.email && <p className="mt-2 text-left text-sm text-red-700">{errors.email.message}</p>}
        </form>
      )}
    </section>
  )
}