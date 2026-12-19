import { Link } from "react-router-dom"
import { Minus, Plus, X } from "lucide-react"
import { formatPrice } from "@/lib/format"
import { useRemoveCartItem, useUpdateCartItem } from "@/hooks/useCart"

export default function CartLine({ item, onNavigate }) {
  const update = useUpdateCartItem()
  const remove = useRemoveCartItem()

  const max = Math.min(item.stock_quantity, 10)
  const busy = update.isPending || remove.isPending
  const error = update.error?.message || remove.error?.message

  const setQuantity = (quantity) => update.mutate({ itemId: item.id, quantity })

  return (
    <li className="flex gap-4 py-5">
      <Link
        to={`/product/${item.slug}`}
        onClick={onNavigate}
        className="h-28 w-24 shrink-0 overflow-hidden bg-cream"
      >
        {item.image_url && (
          <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/product/${item.slug}`}
            onClick={onNavigate}
            className="font-display text-lg leading-snug text-charcoal hover:text-gold"
          >
            {item.name}
          </Link>
          <button
            onClick={() => remove.mutate(item.id)}
            disabled={busy}
            aria-label={`Remove ${item.name}`}
            className="text-stone hover:text-charcoal disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-stone">{item.variant_label}</p>

        {item.issue && <p className="mt-1 text-xs text-gold">{item.issue}</p>}

        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-center border border-border">
            <button
              onClick={() => setQuantity(item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              aria-label="Decrease quantity"
              className="p-2 hover:text-gold disabled:opacity-40"
            >
              <Minus size={14} />
            </button>
            <span className="w-8 text-center text-sm" aria-live="polite">{item.quantity}</span>
            <button
              onClick={() => setQuantity(item.quantity + 1)}
              disabled={busy || item.quantity >= max}
              aria-label="Increase quantity"
              className="p-2 hover:text-gold disabled:opacity-40"
            >
              <Plus size={14} />
            </button>
          </div>

          <p className="text-sm text-charcoal">
            {formatPrice(item.line_total)}
            {item.original_price > item.unit_price && (
              <span className="ml-2 text-xs text-stone line-through">
                {formatPrice(item.original_price * item.quantity)}
              </span>
            )}
          </p>
        </div>

        {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
      </div>
    </li>
  )
}