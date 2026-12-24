import { useEffect, useState } from "react"
import { Search } from "lucide-react"

export const inputClass =
  "w-full border border-border bg-ivory px-3 py-2 text-sm text-charcoal outline-none focus:border-gold"
export const primaryBtn =
  "bg-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-50"
export const ghostBtn =
  "border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-charcoal transition-colors hover:border-gold hover:text-gold disabled:opacity-50"
export const linkBtn =
  "text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold disabled:opacity-50"

export const STATUS_LABEL = {
  pending: "Awaiting payment",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
}

const STATUS_STYLE = {
  pending: "border-sand text-stone",
  paid: "border-gold text-gold",
  processing: "border-gold text-gold",
  shipped: "border-charcoal text-charcoal",
  delivered: "border-charcoal bg-charcoal text-ivory",
  cancelled: "border-border text-stone",
  refunded: "border-border text-stone",
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block whitespace-nowrap border px-2 py-1 text-[10px] uppercase tracking-[0.2em] ${
        STATUS_STYLE[status] ?? "border-border text-stone"
      }`}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl text-charcoal">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Field({ label, error, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs uppercase tracking-[0.2em] text-stone">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
    </label>
  )
}

export function SearchBox({ initial = "", onSearch, placeholder = "Search" }) {
  const [text, setText] = useState(initial)
  useEffect(() => setText(initial), [initial])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSearch(text.trim())
      }}
      className="flex w-full max-w-sm items-center border border-border bg-ivory"
    >
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full bg-transparent px-4 py-2 text-sm text-charcoal outline-none"
      />
      <button type="submit" aria-label="Search" className="px-3 text-charcoal hover:text-gold">
        <Search size={18} strokeWidth={1.5} />
      </button>
    </form>
  )
}

export function QueryState({ query, children }) {
  if (query.isPending) return <p className="py-16 text-center text-stone">Loading...</p>
  if (query.isError) {
    return (
      <div className="py-16 text-center">
        <p className="text-charcoal">{query.error?.message || "We could not load this."}</p>
        <button onClick={() => query.refetch()} className={`${ghostBtn} mt-6`}>
          Try again
        </button>
      </div>
    )
  }
  return children(query.data)
}

export function Empty({ text }) {
  return <p className="border border-dashed border-border py-16 text-center text-stone">{text}</p>
}