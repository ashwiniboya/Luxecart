import { Link } from "react-router-dom"
import { motion } from "motion/react"

export default function Hero() {
  return (
    <section className="bg-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 md:grid-cols-2 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <p className="text-xs uppercase tracking-[0.3em] text-gold">The new season</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] text-charcoal md:text-7xl">
            Shop Beyond Ordinary.
          </h1>
          <p className="mt-6 max-w-md text-stone">
            Considered pieces in clothing, bags, footwear, watches and home. Made to be kept.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              to="/shop"
              className="bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold"
            >
              Shop the collection
            </Link>
            <Link
              to="/shop?sort=newest"
              className="border border-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-charcoal transition-colors hover:border-gold hover:text-gold"
            >
              New arrivals
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="aspect-[4/5] overflow-hidden bg-beige"
        >
          <img
            src="https://picsum.photos/seed/luxecart-hero/1200/1500"
            alt="LuxeCart new season collection"
            className="h-full w-full object-cover"
          />
        </motion.div>
      </div>
    </section>
  )
}