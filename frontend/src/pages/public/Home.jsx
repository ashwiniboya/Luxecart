import { Link } from "react-router-dom"
import { motion } from "motion/react"
import { ArrowRight } from "lucide-react"
import { fadeUp, stagger } from "@/lib/motion"

export default function Home() {
  return (
    <section className="mx-auto grid min-h-[80vh] max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
      <motion.div variants={stagger} initial="hidden" animate="visible">
        <motion.p variants={fadeUp} className="text-xs uppercase tracking-[0.35em] text-gold">
          New Season Collection
        </motion.p>
        <motion.h1 variants={fadeUp} className="mt-5 text-6xl leading-[1.05] text-charcoal md:text-8xl">
          Shop Beyond <em className="text-gold">Ordinary.</em>
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-6 max-w-md text-stone">
          Considered design, exceptional materials, and pieces made to be kept.
          Discover a more refined way to shop.
        </motion.p>
        <motion.div variants={fadeUp} className="mt-10 flex gap-4">
          <Link
            to="/shop"
            className="group inline-flex items-center gap-3 bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold"
          >
            Explore Collection
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            to="/shop?sort=newest"
            className="border border-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-charcoal transition-colors hover:bg-charcoal hover:text-ivory"
          >
            New Arrivals
          </Link>
        </motion.div>
      </motion.div>

      {/* Image placeholder: real photography comes in Phase 6 */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="aspect-[4/5] bg-gradient-to-br from-beige via-cream to-sand"
      />
    </section>
  )
}