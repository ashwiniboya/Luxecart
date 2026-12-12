import { NavLink, Outlet } from "react-router-dom"
import { LayoutDashboard, Package, Tags, Boxes, ClipboardList, Users, Star } from "lucide-react"

const items = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
]

export default function AdminLayout() {
  return (
    <div className="grid min-h-screen md:grid-cols-[250px_1fr]">
      <aside className="bg-charcoal p-6 text-ivory">
        <h1 className="font-display text-2xl">LuxeCart <span className="text-gold">Admin</span></h1>
        <nav className="mt-10 flex flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors ${
                  isActive ? "bg-white/10 text-ivory" : "text-sand hover:bg-white/5"
                }`
              }
            >
              <Icon size={18} strokeWidth={1.5} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="bg-cream/50 p-8"><Outlet /></main>
    </div>
  )
}