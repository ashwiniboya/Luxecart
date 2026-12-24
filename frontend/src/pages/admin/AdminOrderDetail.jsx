import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { getAdminOrder, updateOrderStatus } from "@/services/admin"
import { formatPrice } from "@/lib/format"
import OrderTracker from "@/components/orders/OrderTracker"
import { formatDateTime, inputClass, linkBtn, PageHeader, primaryBtn, ghostBtn, QueryState, StatusBadge, STATUS_LABEL } from "@/components/admin/ui"

const ACTION_LABEL = {
  processing: "Start processing",
  shipped: "Mark as shipped",
  delivered: "Mark as delivered",
  cancelled: "Cancel order",
}

export default function AdminOrderDetail() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [note, setNote] = useState("")
  const [confirmCancel, setConfirmCancel] = useState(false)

  const query = useQuery({
    queryKey: ["admin-order", id],
    queryFn: () => getAdminOrder(id),
    retry: (count, err) => err?.status !== 404 && count < 2,
  })

  const change = useMutation({
    mutationFn: (status) => updateOrderStatus(id, { status, note: note.trim() || null }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin-order", id], updated)
      ;["admin-orders", "admin-stats", "order", "orders", "products", "product", "admin-inventory"].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
      setNote("")
      setConfirmCancel(false)
    },
  })

  return (
    <QueryState query={query}>
      {(order) => {
        const s = order.shipping
        return (
          <>
            <PageHeader
              title={`Order ${order.order_number}`}
              subtitle={`${formatDateTime(order.created_at)} | ${order.customer_email ?? ""}`}
              action={<Link to="/admin/orders" className={linkBtn}>Back to orders</Link>}
            />

            <div className="mb-10 flex items-center gap-3 text-sm text-stone">
              Status: <StatusBadge status={order.status} />
              {order.payment_status && <span>Payment: {order.payment_status}</span>}
            </div>

            <div className="mb-10"><OrderTracker order={order} /></div>

            {order.allowed_next.length > 0 && (
              <section className="mb-10 space-y-4 border border-gold/40 bg-cream p-6">
                <h2 className="font-display text-2xl text-charcoal">Update status</h2>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={200}
                  placeholder="Note for the history (optional)"
                  aria-label="Status note"
                  className={inputClass}
                />
                {change.isError && <p className="text-sm text-red-700">{change.error.message}</p>}
                <div className="flex flex-wrap items-center gap-4">
                  {order.allowed_next.map((status) =>
                    status === "cancelled" ? (
                      confirmCancel ? (
                        <span key={status} className="flex items-center gap-3 text-sm">
                          Cancel this unpaid order? Stock will be restored.
                          <button onClick={() => change.mutate(status)} disabled={change.isPending} className="underline hover:text-gold">Yes, cancel</button>
                          <button onClick={() => setConfirmCancel(false)} className="underline hover:text-gold">No</button>
                        </span>
                      ) : (
                        <button key={status} onClick={() => setConfirmCancel(true)} className={ghostBtn}>
                          {ACTION_LABEL[status]}
                        </button>
                      )
                    ) : (
                      <button key={status} onClick={() => change.mutate(status)} disabled={change.isPending} className={primaryBtn}>
                        {change.isPending ? "Saving..." : ACTION_LABEL[status]}
                      </button>
                    )
                  )}
                </div>
              </section>
            )}

            <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
              <ul className="divide-y divide-border border-y border-border">
                {order.items.map((item) => (
                  <li key={item.id} className="flex gap-4 py-5 text-sm">
                    <div className="h-20 w-16 shrink-0 overflow-hidden bg-cream">
                      {item.image_url && <img src={item.image_url} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-display text-lg text-charcoal">{item.product_name}</p>
                      <p className="text-xs text-stone">{item.variant_label} | SKU {item.sku}</p>
                      <p className="mt-1 text-stone">{formatPrice(item.unit_price)} x {item.quantity}</p>
                    </div>
                    <p className="text-charcoal">{formatPrice(item.line_total)}</p>
                  </li>
                ))}
              </ul>

              <aside className="space-y-8 text-sm text-stone">
                <div className="space-y-2 bg-cream p-5">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
                  {order.discount_amount > 0 && (
                    <div className="flex justify-between text-gold"><span>Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}</span><span>-{formatPrice(order.discount_amount)}</span></div>
                  )}
                  <div className="flex justify-between"><span>Shipping{order.shipping_method ? ` (${order.shipping_method})` : ""}</span><span>{formatPrice(order.shipping_amount)}</span></div>
                  <div className="flex justify-between border-t border-border pt-3 text-base text-charcoal"><span>Total</span><span>{formatPrice(order.total)}</span></div>
                </div>

                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.2em] text-charcoal">Ship to</p>
                  <p>{s.full_name}</p><p>{s.line1}</p>{s.line2 && <p>{s.line2}</p>}
                  <p>{s.city}, {s.state} {s.postal_code}</p><p>{s.country}</p><p>{s.phone}</p>
                </div>

                <div>
                  <p className="mb-2 text-xs uppercase tracking-[0.2em] text-charcoal">History</p>
                  <ul className="space-y-2">
                    {order.history.map((h, i) => (
                      <li key={i}>
                        <span className="text-charcoal">{STATUS_LABEL[h.status] ?? h.status}</span>
                        {h.note && <span className="block text-xs">{h.note}</span>}
                        <span className="block text-xs">{formatDateTime(h.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          </>
        )
      }}
    </QueryState>
  )
}