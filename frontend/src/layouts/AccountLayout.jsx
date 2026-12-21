import { NavLink, Outlet } from "react-router-dom"

const tabs = [
  { to: "/account/profile", label: "Profile" },
  { to: "/account/addresses", label: "Addresses" },
  { to: "/account/orders", label: "Orders" },
  { to: "/wishlist", label: "Wishlist" },
]

export default function AccountLayout() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-14">
      <div className="mb-8 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">My account</p>
        <h1 className="mt-2 font-display text-5xl text-charcoal">Your LuxeCart</h1>
      </div>

      <nav
        aria-label="Account"
        className="mb-12 flex flex-wrap justify-center gap-x-8 gap-y-3 border-y border-border py-4"
      >
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            className={({ isActive }) =>
              `text-xs uppercase tracking-[0.2em] transition-colors ${
                isActive ? "text-gold" : "text-stone hover:text-charcoal"
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </section>
  )
}