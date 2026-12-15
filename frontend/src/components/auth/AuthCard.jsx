export const primaryBtn =
  "w-full bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60"

export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-6 py-16">
      <p className="text-xs uppercase tracking-[0.3em] text-gold">LuxeCart</p>
      <h1 className="mt-3 text-5xl text-charcoal">{title}</h1>
      {subtitle && <p className="mt-3 text-stone">{subtitle}</p>}
      <div className="mt-10">{children}</div>
      {footer && <div className="mt-8 text-sm text-stone">{footer}</div>}
    </section>
  )
}