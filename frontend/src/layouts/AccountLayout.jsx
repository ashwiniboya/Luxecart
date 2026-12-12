import { NavLink, Outlet } from "react-router-dom"

const items = [
  { to: "/account/profile", label: "Profile" },
  { to: "/account/addresses", label: "Addresses" },
  { to: "/account/orders", label: "Orders" },
]

export default function AccountLayout() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-[220px_1fr]">
      <aside>
        <h2 className="text-3xl">My Account</h2>
        <nav className="mt-6 flex gap-4 md:flex-col">
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              className={({ isActive }) =>
                `text-sm uppercase tracking-[0.2em] ${isActive ? "text-charcoal" : "text-stone hover:text-charcoal"}`
              }
            >
              {i.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div><Outlet /></div>
    </div>
  )
}