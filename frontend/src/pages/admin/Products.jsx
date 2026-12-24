import { useState } from "react"
import { Link } from "react-router-dom"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { archiveProduct, getAdminProducts } from "@/services/admin"
import { useUrlParams } from "@/hooks/useUrlParams"
import { formatPrice } from "@/lib/format"
import Pagination from "@/components/shop/Pagination"
import { Empty, PageHeader, QueryState, SearchBox, linkBtn, primaryBtn } from "@/components/admin/ui"

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
]

export default function Products() {
  const url = useUrlParams()
  const queryClient = useQueryClient()
  const q = url.get("q")
  const status = url.get("status", "all")
  const [confirmId, setConfirmId] = useState(null)

  const query = useQuery({
    queryKey: ["admin-products", { q, status, page: url.page }],
    queryFn: () => getAdminProducts({ q, status, page: url.page, page_size: 20 }),
    placeholderData: keepPreviousData,
  })

  const archive = useMutation({
    mutationFn: archiveProduct,
    onSuccess: () => {
      setConfirmId(null)
      queryClient.invalidateQueries({ queryKey: ["admin-products"] })
      queryClient.invalidateQueries({ queryKey: ["products"] })
      queryClient.invalidateQueries({ queryKey: ["product"] })
    },
  })

  return (
    <>
      <PageHeader
        title="Products"
        action={<Link to="/admin/products/new" className={primaryBtn}>Add product</Link>}
      />

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <SearchBox initial={q} placeholder="Search products" onSearch={(v) => url.set({ q: v })} />
        <div className="flex gap-2" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => url.set({ status: f.value === "all" ? "" : f.value })}
              aria-pressed={status === f.value}
              className={`border px-3 py-2 text-xs uppercase tracking-[0.2em] ${
                status === f.value ? "border-charcoal bg-charcoal text-ivory" : "border-border hover:border-gold"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {archive.isError && <p className="mb-4 text-sm text-red-700">{archive.error.message}</p>}

      <QueryState query={query}>
        {(data) =>
          data.items.length === 0 ? (
            <Empty text="No products found." />
          ) : (
            <>
              <div className="overflow-x-auto border border-border">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-cream text-xs uppercase tracking-[0.2em] text-stone">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.items.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="h-14 w-12 shrink-0 overflow-hidden bg-cream">
                              {p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}
                            </div>
                            <div>
                              <Link to={`/admin/products/${p.id}`} className="text-charcoal hover:text-gold">{p.name}</Link>
                              {p.is_featured && <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-gold">Featured</span>}
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-stone">{p.category_name ?? "None"}</td>
                        <td className="p-3 text-charcoal">
                          {formatPrice(p.base_price)}
                          {p.discount_percent > 0 && <span className="ml-1 text-xs text-gold">-{Math.round(p.discount_percent)}%</span>}
                        </td>
                        <td className={`p-3 ${p.stock_total <= 5 ? "text-gold" : "text-charcoal"}`}>
                          {p.stock_total}
                          <span className="ml-1 text-xs text-stone">({p.variant_count} variants)</span>
                        </td>
                        <td className="p-3 text-xs uppercase tracking-[0.2em] text-stone">
                          {p.is_active ? "Active" : "Archived"}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-4">
                            <Link to={`/admin/products/${p.id}`} className={linkBtn}>Edit</Link>
                            {p.is_active &&
                              (confirmId === p.id ? (
                                <span className="flex items-center gap-2 text-xs">
                                  Archive?
                                  <button onClick={() => archive.mutate(p.id)} disabled={archive.isPending} className="underline hover:text-gold">Yes</button>
                                  <button onClick={() => setConfirmId(null)} className="underline hover:text-gold">No</button>
                                </span>
                              ) : (
                                <button onClick={() => setConfirmId(p.id)} className={linkBtn}>Archive</button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => url.set({ page: p === 1 ? "" : p })} />
            </>
          )
        }
      </QueryState>
    </>
  )
}