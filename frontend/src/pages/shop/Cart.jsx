import { Link } from "react-router-dom"
import { ShoppingBag } from "lucide-react"
import { useCart } from "@/hooks/useCart"
import { formatPrice } from "@/lib/format"
import CartLine from "@/components/cart/CartLine"

export default function Cart() {
  const { data: cart, isPending, isError, refetch } = useCart()

  return (
    <section className="mx-auto max-w-6xl px-6 py-14">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Cart</p>
        <h1 className="mt-2 font-display text-5xl text-charcoal">Your shopping cart</h1>
      </div>

      {isPending ? (
        <p className="py-20 text-center text-stone">Loading...</p>
      ) : isError ? (
        <div className="py-20 text-center">
          <p className="text-charcoal">We could not load your cart.</p>
          <button
            onClick={() => refetch()}
            className="mt-6 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
          >
            Try again
          </button>
        </div>
      ) : cart.items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <ShoppingBag size={36} strokeWidth={1.2} className="text-sand" />
          <p className="font-display text-3xl text-charcoal">Your cart is empty</p>
          <Link
            to="/shop"
            className="bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
          >
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-border border-y border-border">
            {cart.items.map((item) => (
              <CartLine key={item.id} item={item} />
            ))}
          </ul>

          <aside className="h-fit space-y-4 bg-cream p-6">
            <h2 className="font-display text-2xl text-charcoal">Order summary</h2>

            <div className="flex justify-between text-sm text-charcoal">
              <span>Subtotal ({cart.item_count} {cart.item_count === 1 ? "item" : "items"})</span>
              <span>{formatPrice(cart.subtotal)}</span>
            </div>
            {cart.savings > 0 && (
              <div className="flex justify-between text-sm text-gold">
                <span>You save</span>
                <span>{formatPrice(cart.savings)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-stone">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>

            <div className="flex justify-between border-t border-border pt-4 text-lg text-charcoal">
              <span>Total</span>
              <span>{formatPrice(cart.subtotal)}</span>
            </div>
            <p className="text-xs text-stone">Shipping and coupons are applied at checkout.</p>

            <Link
              to="/checkout"
              className="block bg-charcoal px-6 py-4 text-center text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
            >
              Proceed to checkout
            </Link>
            <Link
              to="/shop"
              className="block text-center text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </section>
  )
}