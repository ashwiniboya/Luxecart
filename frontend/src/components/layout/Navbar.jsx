import { useState } from "react"
import { Link, NavLink } from "react-router-dom"
import { AnimatePresence, motion } from "motion/react"
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react"

const links = [
  { to: "/shop", label: "Shop" },
  { to: "/shop?sort=newest", label: "New Arrivals" },
  { to: "/shop?collection=trending", label: "Collections" },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-ivory/85 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        {/* Mobile menu button */}
        <button
          className="md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>

        {/* Desktop links */}
        <nav className="hidden items-center gap-10 md:flex">
          {links.map((l) => (
            <NavLink
              key={l.label}
              to={l.to}
              className="text-xs uppercase tracking-[0.2em] text-stone transition-colors hover:text-charcoal"
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Logo */}
        <Link to="/" className="font-display text-3xl tracking-wide text-charcoal">
          LuxeCart
        </Link>

        {/* Icons */}
        <div className="flex items-center gap-5 text-charcoal">
          <Link to="/shop" aria-label="Search" className="hidden sm:block hover:text-gold transition-colors"><Search size={20} strokeWidth={1.5} /></Link>
          <Link to="/wishlist" aria-label="Wishlist" className="hidden sm:block hover:text-gold transition-colors"><Heart size={20} strokeWidth={1.5} /></Link>
          <Link to="/login" aria-label="Account" className="hover:text-gold transition-colors"><User size={20} strokeWidth={1.5} /></Link>
          <Link to="/cart" aria-label="Cart" className="hover:text-gold transition-colors"><ShoppingBag size={20} strokeWidth={1.5} /></Link>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border md:hidden"
          >
            <div className="flex flex-col gap-5 px-6 py-6">
              {links.map((l) => (
                <Link
                  key={l.label}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="text-sm uppercase tracking-[0.2em] text-charcoal"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}