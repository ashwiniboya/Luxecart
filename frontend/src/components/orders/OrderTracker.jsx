import { Check } from "lucide-react"

const STEPS = [
  { key: "pending", label: "Order placed" },
  { key: "paid", label: "Payment received" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
]

const formatDate = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""

export default function OrderTracker({ order }) {
  const when = (status) => order.history.find((h) => h.status === status)?.created_at

  if (order.status === "cancelled" || order.status === "refunded") {
    const label = order.status === "cancelled" ? "Order cancelled" : "Order refunded"
    return (
      <div className="border border-border bg-cream p-5 text-center">
        <p className="text-sm text-charcoal">{label}</p>
        {when(order.status) && <p className="mt-1 text-xs text-stone">{formatDate(when(order.status))}</p>}
      </div>
    )
  }

  const current = Math.max(0, STEPS.findIndex((s) => s.key === order.status))

  return (
    <ol className="grid gap-5 md:grid-cols-5" aria-label="Order progress">
      {STEPS.map((step, i) => {
        const done = i <= current
        return (
          <li
            key={step.key}
            aria-current={i === current ? "step" : undefined}
            className="flex items-center gap-3 md:flex-col md:text-center"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs ${
                done ? "border-gold bg-gold text-ivory" : "border-border text-stone"
              }`}
            >
              {done ? <Check size={16} /> : i + 1}
            </span>
            <span>
              <span className={`block text-sm ${done ? "text-charcoal" : "text-stone"}`}>{step.label}</span>
              {when(step.key) && <span className="block text-xs text-stone">{formatDate(when(step.key))}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}