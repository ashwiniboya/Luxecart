import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { getStats } from "@/services/admin"
import { formatPrice } from "@/lib/format"
import { PageHeader, QueryState, STATUS_LABEL, StatusBadge, formatDateTime } from "@/components/admin/ui"

function Card({ label, value, to, hint }) {
  const body = (
    <>
      <p className="text-xs uppercase tracking-[0.2em] text-stone">{label}</p>
      <p className="mt-2 font-display text-4xl text-charcoal">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone">{hint}</p>}
    </>
  )
  const base = "block border border-border bg-cream p-5"
  return to ? (
    <Link to={to} className={`${base} transition-colors hover:border-gold`}>{body}</Link>
  ) : (
    <div className={base}>{body}</div>
  )
}

export default function Dashboard() {
  const query = useQuery({ queryKey: ["admin-stats"], queryFn: getStats })

  return (
    <>
      <PageHeader title="Dashboard" subtitle="How the store is doing." />
      <QueryState query={query}>
        {(d) => {
          const max = Math.max(1, ...d.sales_by_day.map((x) => x.total))
          return (
            <div className="space-y-10">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card label="Total sales" value={formatPrice(d.total_sales)} hint="Paid orders only" />
                <Card label="Orders" value={d.total_orders} to="/admin/orders" hint={`${d.pending_orders} awaiting payment`} />
                <Card label="Customers" value={d.total_customers} to="/admin/customers" />
                <Card label="Low stock" value={d.low_stock_variants} to="/admin/inventory?low_stock=true" hint="5 or fewer left" />
              </div>

              <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
                <section className="border border-border p-5">
                  <h2 className="mb-6 font-display text-2xl text-charcoal">Sales, last 7 days</h2>
                  <div className="flex items-end gap-3" role="img" aria-label="Sales per day for the last 7 days">
                    {d.sales_by_day.map((day) => (
                      <div key={day.date} className="flex flex-1 flex-col items-center justify-end gap-2">
                        <span className="text-[10px] text-stone">{day.total > 0 ? formatPrice(day.total) : ""}</span>
                        <div
                          className="w-full bg-gold"
                          style={{ height: `${Math.max(2, Math.round((day.total / max) * 140))}px` }}
                          title={`${day.date}: ${formatPrice(day.total)}`}
                        />
                        <span className="text-[10px] uppercase text-stone">
                          {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="border border-border p-5">
                  <h2 className="mb-4 font-display text-2xl text-charcoal">Orders by status</h2>
                  {Object.keys(d.orders_by_status).length === 0 ? (
                    <p className="text-sm text-stone">No orders yet.</p>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {Object.entries(d.orders_by_status).map(([status, count]) => (
                        <li key={status} className="flex justify-between text-charcoal">
                          <Link to={`/admin/orders?status=${status}`} className="hover:text-gold">
                            {STATUS_LABEL[status] ?? status}
                          </Link>
                          <span>{count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <section>
                <div className="mb-4 flex items-end justify-between">
                  <h2 className="font-display text-2xl text-charcoal">Recent orders</h2>
                  <Link to="/admin/orders" className="text-xs uppercase tracking-[0.2em] underline underline-offset-4 hover:text-gold">
                    View all
                  </Link>
                </div>
                {d.recent_orders.length === 0 ? (
                  <p className="text-sm text-stone">No orders yet.</p>
                ) : (
                  <ul className="divide-y divide-border border-y border-border">
                    {d.recent_orders.map((o) => (
                      <li key={o.id}>
                        <Link
                          to={`/admin/orders/${o.id}`}
                          className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm hover:text-gold"
                        >
                          <span>
                            <span className="block text-charcoal">{o.order_number}</span>
                            <span className="text-xs text-stone">{o.customer_name} | {formatDateTime(o.created_at)}</span>
                          </span>
                          <span className="flex items-center gap-4">
                            <StatusBadge status={o.status} />
                            <span className="text-charcoal">{formatPrice(o.total)}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )
        }}
      </QueryState>
    </>
  )
}