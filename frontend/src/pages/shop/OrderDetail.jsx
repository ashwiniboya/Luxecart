import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { cancelOrder, getOrder } from "@/services/orders"
import { useRazorpayPayment } from "@/hooks/useRazorpayPayment"
import { formatPrice } from "@/lib/format"
import OrderTracker from "@/components/orders/OrderTracker"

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
  value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""

export default function OrderDetail() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const { pay, paying, error: payError } = useRazorpayPayment()

  const { data: order, isPending, isError, error, refetch } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrder(id),
    retry: (count, err) => err?.status !== 404 && count < 2,
  })

  const cancel = useMutation({
    mutationFn: () => cancelOrder(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", id], updated)
      queryClient.invalidateQueries({ queryKey: ["products"] })
      queryClient.invalidateQueries({ queryKey: ["product"] })
      setConfirming(false)
    },
  })

  if (isPending) return <p className="py-24 text-center text-stone">Loading...</p>

  if (isError) {
    const notFound = error?.status === 404
    return (
      <div className="px-6 py-24 text-center">
        <p className="font-display text-4xl text-charcoal">
          {notFound ? "Order not found" : "We could not load this order"}
        </p>
        <div className="mt-8 flex justify-center gap-4">
          {!notFound && (
            <button onClick={() => refetch()} className="border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold">
              Try again
            </button>
          )}
          <Link to="/shop" className="bg-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold">
            Back to shop
          </Link>
        </div>
      </div>
    )
  }

  const heading =
    order.status === "paid"
      ? "Thank you for your order"
      : order.status === "pending"
        ? "Your order is waiting for payment"
        : order.status === "cancelled"
          ? "This order was cancelled"
          : "Your order"

  const s = order.shipping

  return (
    <section className="mx-auto max-w-4xl px-6 py-14">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Order {order.order_number}</p>
        <h1 className="mt-2 font-display text-5xl text-charcoal">{heading}</h1>
        <p className="mt-3 text-sm text-stone">
          Status: <span className="text-charcoal">{STATUS_LABEL[order.status] ?? order.status}</span>
          {order.created_at && ` | Placed ${formatDate(order.created_at)}`}
        </p>
      </div>
            <div className="mb-10">
        <OrderTracker order={order} />
      </div>

      {order.status === "pending" && (
        <div className="mb-10 border border-gold/40 bg-cream p-6 text-center">
          <p className="text-sm text-charcoal">Your items are reserved. Pay to confirm this order.</p>
          {payError && <p className="mt-3 text-sm text-red-700">{payError}</p>}
          {cancel.isError && <p className="mt-3 text-sm text-red-700">{cancel.error.message}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => pay(id)}
              disabled={paying}
              className="bg-charcoal px-8 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold disabled:opacity-50"
            >
              {paying ? "Opening payment..." : `Pay ${formatPrice(order.total)}`}
            </button>

            {confirming ? (
              <span className="flex items-center gap-3 text-sm">
                Cancel this order?
                <button onClick={() => cancel.mutate()} disabled={cancel.isPending} className="underline hover:text-gold">
                  {cancel.isPending ? "Cancelling..." : "Yes, cancel"}
                </button>
                <button onClick={() => setConfirming(false)} className="underline hover:text-gold">
                  Keep order
                </button>
              </span>
            ) : (
              <button onClick={() => setConfirming(true)} className="text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold">
                Cancel order
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-10 md:grid-cols-[1fr_280px]">
        <ul className="divide-y divide-border border-y border-border">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-4 py-5">
              <div className="h-24 w-20 shrink-0 overflow-hidden bg-cream">
                {item.image_url && <img src={item.image_url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1 text-sm">
                <p className="font-display text-lg text-charcoal">{item.product_name}</p>
                <p className="text-xs text-stone">{item.variant_label} | SKU {item.sku}</p>
                <p className="mt-2 text-stone">{formatPrice(item.unit_price)} x {item.quantity}</p>
              </div>
              <p className="text-sm text-charcoal">{formatPrice(item.line_total)}</p>
            </li>
          ))}
        </ul>

        <aside className="space-y-8">
          <div className="space-y-2 bg-cream p-5 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-gold">
                <span>Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}</span>
                <span>-{formatPrice(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping{order.shipping_method ? ` (${order.shipping_method})` : ""}</span>
              <span>{formatPrice(order.shipping_amount)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base text-charcoal">
              <span>Total</span><span>{formatPrice(order.total)}</span>
            </div>
          </div>

          <div className="text-sm text-stone">
            <p className="mb-2 text-xs uppercase tracking-[0.2em] text-charcoal">Shipping to</p>
            <p>{s.full_name}</p>
            <p>{s.line1}</p>
            {s.line2 && <p>{s.line2}</p>}
            <p>{s.city}, {s.state} {s.postal_code}</p>
            <p>{s.country}</p>
            <p>{s.phone}</p>
          </div>

          <div className="text-sm text-stone">
            <p className="mb-2 text-xs uppercase tracking-[0.2em] text-charcoal">History</p>
            <ul className="space-y-2">
              {order.history.map((h, i) => (
                <li key={i}>
                  <span className="text-charcoal">{STATUS_LABEL[h.status] ?? h.status}</span>
                  {h.created_at && <span className="block text-xs">{formatDate(h.created_at)}</span>}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

            <div className="mt-12 flex justify-center gap-8">
        <Link to="/account/orders" className="text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold">
          My orders
        </Link>
        <Link to="/shop" className="text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold">
          Continue shopping
        </Link>
      </div>
    </section>
  )
}