import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { getCustomers } from "@/services/admin"
import { useUrlParams } from "@/hooks/useUrlParams"
import { formatPrice } from "@/lib/format"
import Pagination from "@/components/shop/Pagination"
import { Empty, PageHeader, QueryState, SearchBox } from "@/components/admin/ui"

export default function Customers() {
  const url = useUrlParams()
  const q = url.get("q")

  const query = useQuery({
    queryKey: ["admin-customers", { q, page: url.page }],
    queryFn: () => getCustomers({ q, page: url.page, page_size: 20 }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone with an account." />
      <div className="mb-6">
        <SearchBox initial={q} placeholder="Search name or email" onSearch={(v) => url.set({ q: v })} />
      </div>

      <QueryState query={query}>
        {(data) =>
          data.items.length === 0 ? (
            <Empty text="No customers found." />
          ) : (
            <>
              <div className="overflow-x-auto border border-border">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-cream text-xs uppercase tracking-[0.2em] text-stone">
                    <tr>
                      <th className="p-3">Name</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Joined</th>
                      <th className="p-3">Orders</th>
                      <th className="p-3">Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.items.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 text-charcoal">
                          {c.full_name || "No name"}
                          {c.role === "admin" && <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-gold">Admin</span>}
                        </td>
                        <td className="p-3 text-stone">{c.email}</td>
                        <td className="p-3 text-stone">{c.phone || "-"}</td>
                        <td className="p-3 text-stone">
                          {c.created_at ? new Date(c.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" }) : ""}
                        </td>
                        <td className="p-3 text-charcoal">{c.orders}</td>
                        <td className="p-3 text-charcoal">{formatPrice(c.total_spent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => url.set({ q, page: p === 1 ? "" : p })} />
            </>
          )
        }
      </QueryState>
    </>
  )
}