import { useState } from "react"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { AnimatePresence, motion } from "motion/react"
import { Heart, Menu, LogOut, Search, ShoppingBag, User, X } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useCart } from "@/hooks/useCart"
import { openCartDrawer } from "@/lib/cartDrawer"
import CartDrawer from "@/components/cart/CartDrawer"

const links = [
  { to: "/shop", label: "Shop" },
  { to: "/shop?sort=newest", label: "New Arrivals" },
  { to: "/shop?collection=trending", label: "Collections" },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { session, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: cart } = useCart()
  const cartCount = cart?.item_count ?? 0

  const handleLogout = async () => {
    await signOut()
    queryClient.clear() // forget this user's cart and wishlist
    setOpen(false)
    navigate("/login", { replace: true })
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-ivory/85 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        {/* Mobile menu button (only when logged in) */}
        {session ? (
                    <button
            className="md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        ) : (
          <span className="md:hidden" />
        )}

        {/* Desktop links (only when logged in) */}
        <nav className="hidden items-center gap-10 md:flex">
          {session &&
            links.map((l) => (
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
        <Link
          to={session ? "/" : "/login"}
          className="font-display text-3xl tracking-wide text-charcoal"
        >
          LuxeCart
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-5 text-charcoal">
          {session ? (
            <>
              <Link to="/shop" aria-label="Search" className="hidden transition-colors hover:text-gold sm:block">
                <Search size={20} strokeWidth={1.5} />
              </Link>
              <Link to="/wishlist" aria-label="Wishlist" className="hidden transition-colors hover:text-gold sm:block">
                <Heart size={20} strokeWidth={1.5} />
              </Link>

              {isAdmin && (
                <Link to="/admin" className="hidden text-xs uppercase tracking-[0.2em] hover:text-gold sm:block">
                  Admin
                </Link>
              )}

              <Link to="/account/profile" aria-label="Account" className="transition-colors hover:text-gold">
                <User size={20} strokeWidth={1.5} />
              </Link>

              <button
                onClick={openCartDrawer}
                aria-label={`Open cart, ${cartCount} items`}
                className="relative transition-colors hover:text-gold"
              >
                <ShoppingBag size={20} strokeWidth={1.5} />
                  {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 1.5 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] text-ivory"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </button>
                            <span role="status" className="sr-only">
                {cartCount} {cartCount === 1 ? "item" : "items"} in cart
              </span>

              <button
                onClick={handleLogout}
                aria-label="Logout"
                className="flex items-center gap-1 text-xs uppercase tracking-[0.2em] transition-colors hover:text-gold"
              >
                <LogOut size={18} strokeWidth={1.5} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-xs uppercase tracking-[0.2em] transition-colors hover:text-gold">
                Login
              </Link>
              <Link to="/register" className="text-xs uppercase tracking-[0.2em] transition-colors hover:text-gold">
                Register
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile menu (only when logged in) */}
      <AnimatePresence>
        {open && session && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border md:hidden"
          >
            <div className="flex flex-col gap-5 px-6 py-6">
              <Link to="/" onClick={() => setOpen(false)} className="text-sm uppercase tracking-[0.2em] text-charcoal">
                Home
              </Link>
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
              <Link to="/wishlist" onClick={() => setOpen(false)} className="text-sm uppercase tracking-[0.2em] text-charcoal">
                Wishlist
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {session && <CartDrawer />}
    </header>
  )
}