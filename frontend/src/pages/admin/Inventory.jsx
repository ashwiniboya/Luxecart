import { useState } from "react"
import { Link } from "react-router-dom"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { getInventory, updateStock } from "@/services/admin"
import { useUrlParams } from "@/hooks/useUrlParams"
import Pagination from "@/components/shop/Pagination"
import { Empty, inputClass, PageHeader, QueryState, SearchBox } from "@/components/admin/ui"

function StockRow({ row }) {
  const queryClient = useQueryClient()
  const [value, setValue] = useState(String(row.stock_quantity))

  const save = useMutation({
    mutationFn: () => updateStock(row.variant_id, Number(value)),
    onSuccess: () => {
      ;["admin-inventory", "admin-products", "admin-stats", "products", "product"].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
    },
  })

  const valid = /^\d+$/.test(value) && Number(value) <= 100000
  const changed = valid && Number(value) !== row.stock_quantity
  const label = [row.size, row.color].filter(Boolean).join(" / ") || "Standard"

  return (
    <tr>
      <td className="p-3">
        <Link to={`/admin/products/${row.product_id}`} className="text-charcoal hover:text-gold">{row.product_name}</Link>
        {!row.is_active && <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-stone">Hidden</span>}
      </td>
      <td className="p-3 text-stone">{label}</td>
      <td className="p-3 text-stone">{row.sku}</td>
      <td className="p-3">
        <div className="flex items-center gap-3">
          <input
            type="number"
            min="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={`Stock for ${row.product_name} ${label}`}
            className={`${inputClass} w-24`}
          />
          <button
            onClick={() => save.mutate()}
            disabled={!changed || save.isPending}
            className="text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold disabled:no-underline disabled:opacity-40"
          >
            {save.isPending ? "Saving..." : "Save"}
          </button>
          {row.stock_quantity === 0 ? (
            <span className="text-xs uppercase tracking-[0.2em] text-red-700">Out</span>
          ) : row.stock_quantity <= 5 ? (
            <span className="text-xs uppercase tracking-[0.2em] text-gold">Low</span>
          ) : null}
        </div>
        {save.isError && <p className="mt-1 text-xs text-red-700">{save.error.message}</p>}
      </td>
    </tr>
  )
}

export default function Inventory() {
  const url = useUrlParams()
  const q = url.get("q")
  const low = url.get("low_stock") === "true"

  const query = useQuery({
    queryKey: ["admin-inventory", { q, low, page: url.page }],
    queryFn: () => getInventory({ q, low_stock: low, page: url.page, page_size: 20 }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader title="Inventory" subtitle="Edit the stock of each variant." />

      <div className="mb-6 flex flex-wrap items-center gap-6">
        <SearchBox initial={q} placeholder="Search product or SKU" onSearch={(v) => url.set({ q: v, low_stock: low ? "true" : "" })} />
        <label className="flex items-center gap-3 text-sm text-charcoal">
          <input
            type="checkbox"
            checked={low}
            onChange={(e) => url.set({ q, low_stock: e.target.checked ? "true" : "" })}
            className="h-4 w-4 accent-[#b08d57]"
          />
          Low stock only (5 or fewer)
        </label>
      </div>

      <QueryState query={query}>
        {(data) =>
          data.items.length === 0 ? (
            <Empty text="Nothing to show." />
          ) : (
            <>
              <div className="overflow-x-auto border border-border">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-cream text-xs uppercase tracking-[0.2em] text-stone">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Option</th>
                      <th className="p-3">SKU</th>
                      <th className="p-3">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.items.map((row) => (
                      <StockRow key={`${row.variant_id}-${row.stock_quantity}`} row={row} />
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => url.set({ q, low_stock: low ? "true" : "", page: p === 1 ? "" : p })} />
            </>
          )
        }
      </QueryState>
    </>
  )
}