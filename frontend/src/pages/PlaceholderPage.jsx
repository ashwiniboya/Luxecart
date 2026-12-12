export default function PlaceholderPage({ title }) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <p className="text-xs uppercase tracking-[0.3em] text-gold">Coming soon</p>
      <h1 className="mt-3 text-5xl text-charcoal">{title}</h1>
      <p className="mt-4 max-w-xl text-stone">
        This page will be built in a later phase.
      </p>
    </section>
  )
}