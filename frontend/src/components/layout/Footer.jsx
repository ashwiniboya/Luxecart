import { Link } from "react-router-dom"

export default function Footer() {
  return (
    <footer className="mt-24 bg-charcoal text-ivory">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <h3 className="font-display text-3xl">LuxeCart</h3>
          <p className="mt-3 text-sm text-sand">Shop Beyond Ordinary.</p>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-[0.25em] text-gold">Shop</h4>
          <ul className="mt-4 space-y-3 text-sm text-sand">
            <li><Link to="/shop" className="hover:text-ivory">All Products</Link></li>
            <li><Link to="/shop?sort=newest" className="hover:text-ivory">New Arrivals</Link></li>
            <li><Link to="/wishlist" className="hover:text-ivory">Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-[0.25em] text-gold">Account</h4>
          <ul className="mt-4 space-y-3 text-sm text-sand">
            <li><Link to="/login" className="hover:text-ivory">Sign In</Link></li>
            <li><Link to="/account/orders" className="hover:text-ivory">Orders</Link></li>
            <li><Link to="/account/profile" className="hover:text-ivory">Profile</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs text-sand">
        © {new Date().getFullYear()} LuxeCart. All rights reserved.
      </div>
    </footer>
  )
}