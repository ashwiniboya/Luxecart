import { Link } from "react-router-dom"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { getAdminOrders } from "@/services/admin"
import { useUrlParams } from "@/hooks/useUrlParams"
import { formatPrice } from "@/lib/format"
import Pagination from "@/components/shop/Pagination"
import { Empty, formatDateTime, inputClass, PageHeader, QueryState, SearchBox, STATUS_LABEL, StatusBadge } from "@/components/admin/ui"

export default function Orders() {
  const url = useUrlParams()
  const q = url.get("q")
  const status = url.get("status")

  const query = useQuery({
    queryKey: ["admin-orders", { q, status, page: url.page }],
    queryFn: () => getAdminOrders({ q, status, page: url.page, page_size: 20 }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader title="Orders" />

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <SearchBox initial={q} placeholder="Order number, name or email" onSearch={(v) => url.set({ q: v, status })} />
        <select
          value={status}
          onChange={(e) => url.set({ q, status: e.target.value })}
          aria-label="Filter by status"
          className={`${inputClass} w-auto`}
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      <QueryState query={query}>
        {(data) =>
          data.items.length === 0 ? (
            <Empty text="No orders found." />
          ) : (
            <>
              <div className="overflow-x-auto border border-border">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-cream text-xs uppercase tracking-[0.2em] text-stone">
                    <tr>
                      <th className="p-3">Order</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Items</th>
                      <th className="p-3">Total</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.items.map((o) => (
                      <tr key={o.id}>
                        <td className="p-3">
                          <Link to={`/admin/orders/${o.id}`} className="text-charcoal underline underline-offset-4 hover:text-gold">
                            {o.order_number}
                          </Link>
                        </td>
                        <td className="p-3">
                          <span className="block text-charcoal">{o.customer_name}</span>
                          <span className="text-xs text-stone">{o.customer_email}</span>
                        </td>
                        <td className="p-3 text-stone">{formatDateTime(o.created_at)}</td>
                        <td className="p-3 text-charcoal">{o.item_count}</td>
                        <td className="p-3 text-charcoal">{formatPrice(o.total)}</td>
                        <td className="p-3"><StatusBadge status={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => url.set({ q, status, page: p === 1 ? "" : p })} />
            </>
          )
        }
      </QueryState>
    </>
  )
}