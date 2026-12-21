import { Link, useSearchParams } from "react-router-dom"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Package } from "lucide-react"
import { getOrders } from "@/services/orders"
import { formatPrice } from "@/lib/format"
import Pagination from "@/components/shop/Pagination"

const STATUS_LABEL = {
  pending: "Awaiting payment",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
}

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" }) : ""

export default function Orders() {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = Number(searchParams.get("page")) || 1

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["orders", page],
    queryFn: () => getOrders(page),
    placeholderData: keepPreviousData,
  })

  if (isPending) return <p className="py-16 text-center text-stone">Loading...</p>

  if (isError) {
    return (
      <div className="py-16 text-center">
        <p className="text-charcoal">We could not load your orders.</p>
        <button
          onClick={() => refetch()}
          className="mt-6 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
        >
          Try again
        </button>
      </div>
    )
  }

  if (data.total === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <Package size={36} strokeWidth={1.2} className="text-sand" />
        <p className="font-display text-3xl text-charcoal">No orders yet</p>
        <Link
          to="/shop"
          className="bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
        >
          Start shopping
        </Link>
      </div>
    )
  }

  return (
    <div>
      <ul className="space-y-4">
        {data.items.map((o) => (
          <li key={o.id}>
            <Link
              to={`/orders/${o.id}`}
              className="flex flex-col gap-4 border border-border p-5 transition-colors hover:border-gold sm:flex-row sm:items-center"
            >
              <div className="flex gap-2">
                {o.images.length ? (
                  o.images.map((src, i) => (
                    <img key={i} src={src} alt="" className="h-16 w-14 bg-cream object-cover" />
                  ))
                ) : (
                  <div className="h-16 w-14 bg-cream" />
                )}
              </div>

              <div className="min-w-0 flex-1 text-sm">
                <p className="text-charcoal">{o.order_number}</p>
                <p className="truncate text-stone">
                  {o.first_item_name}
                  {o.item_count > 1 ? ` and more (${o.item_count} items)` : ""}
                </p>
                <p className="text-xs text-stone">{formatDate(o.created_at)}</p>
              </div>

              <div className="text-sm sm:text-right">
                <p className="text-charcoal">{formatPrice(o.total)}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-gold">
                  {STATUS_LABEL[o.status] ?? o.status}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <Pagination
        page={data.page}
        pages={data.pages}
        onChange={(p) => setSearchParams(p === 1 ? {} : { page: String(p) })}
      />
    </div>
  )
}