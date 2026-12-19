import { Link } from "react-router-dom"
import { ShoppingBag } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useCart } from "@/hooks/useCart"
import { setCartDrawerOpen, useCartDrawerOpen } from "@/lib/cartDrawer"
import { formatPrice } from "@/lib/format"
import CartLine from "@/components/cart/CartLine"

export default function CartDrawer() {
  const open = useCartDrawerOpen()
  const { data: cart, isPending, isError } = useCart()
  const close = () => setCartDrawerOpen(false)

  return (
    <Sheet open={open} onOpenChange={setCartDrawerOpen}>
      <SheetContent side="right" className="flex w-full flex-col bg-ivory p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-6">
          <SheetTitle className="font-display text-2xl text-charcoal">Your cart</SheetTitle>
          <SheetDescription className="sr-only">Items in your shopping cart</SheetDescription>
        </SheetHeader>

        {isPending ? (
          <p className="p-6 text-sm text-stone">Loading...</p>
        ) : isError ? (
          <p className="p-6 text-sm text-stone">We could not load your cart.</p>
        ) : cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <ShoppingBag size={32} strokeWidth={1.2} className="text-sand" />
            <p className="font-display text-2xl text-charcoal">Your cart is empty</p>
            <Link
              to="/shop"
              onClick={close}
              className="bg-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-border overflow-y-auto px-6">
              {cart.items.map((item) => (
                <CartLine key={item.id} item={item} onNavigate={close} />
              ))}
            </ul>

            <div className="space-y-4 border-t border-border p-6">
              <div className="flex items-center justify-between text-charcoal">
                <span className="text-xs uppercase tracking-[0.2em]">Subtotal</span>
                <span className="text-lg">{formatPrice(cart.subtotal)}</span>
              </div>
              <p className="text-xs text-stone">Shipping and coupons are applied at checkout.</p>
              <Link
                to="/checkout"
                onClick={close}
                className="block bg-charcoal px-6 py-4 text-center text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
              >
                Checkout
              </Link>
              <Link
                to="/cart"
                onClick={close}
                className="block text-center text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold"
              >
                View cart
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}