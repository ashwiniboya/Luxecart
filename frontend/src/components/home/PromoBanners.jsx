import { Link } from "react-router-dom"

export default function PromoBanners() {
  return (
    <section className="mx-auto grid max-w-7xl gap-6 px-6 py-10 md:grid-cols-2">
      <div className="flex flex-col items-start justify-center bg-charcoal p-10 text-ivory md:p-14">
        <p className="text-xs uppercase tracking-[0.3em] text-sand">Welcome offer</p>
        <h3 className="mt-3 font-display text-4xl">10% off your first order</h3>
        <p className="mt-3 text-sm text-sand">
          Use code <span className="text-gold">WELCOME10</span> on orders above Rs.1,000.
        </p>
        <Link
          to="/shop"
          className="mt-8 border border-ivory px-6 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:border-gold hover:text-gold"
        >
          Start shopping
        </Link>
      </div>

      <div className="flex flex-col items-start justify-center bg-beige p-10 md:p-14">
        <p className="text-xs uppercase tracking-[0.3em] text-stone">Just arrived</p>
        <h3 className="mt-3 font-display text-4xl text-charcoal">The latest additions</h3>
        <p className="mt-3 text-sm text-stone">Fresh pieces, added to the collection this season.</p>
        <Link
          to="/shop?sort=newest"
          className="mt-8 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-charcoal transition-colors hover:border-gold hover:text-gold"
        >
          See what is new
        </Link>
      </div>
    </section>
  )
}