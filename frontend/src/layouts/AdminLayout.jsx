import { Link, NavLink, Outlet } from "react-router-dom"
import RouteEffects from "@/components/layout/RouteEffects"

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/inventory", label: "Inventory" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/customers", label: "Customers" },
  { to: "/admin/reviews", label: "Reviews" },
]

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-ivory md:flex">
            <RouteEffects />
      <aside className="border-b border-border bg-cream md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="px-6 py-5">
          <Link to="/admin" className="font-display text-2xl text-charcoal">LuxeCart</Link>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">Admin</p>
        </div>

        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-6">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `whitespace-nowrap px-3 py-2 text-xs uppercase tracking-[0.2em] transition-colors ${
                  isActive ? "bg-charcoal text-ivory" : "text-stone hover:text-charcoal"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          <Link
            to="/"
            className="whitespace-nowrap px-3 py-2 text-xs uppercase tracking-[0.2em] text-stone hover:text-charcoal md:mt-6"
          >
            Back to store
          </Link>
        </nav>
      </aside>

            <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-6 py-10 outline-none md:px-10">
        <Outlet />
      </main>
    </div>
  )
}