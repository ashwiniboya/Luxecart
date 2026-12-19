import { Link } from "react-router-dom"
import { Heart } from "lucide-react"
import { useWishlist } from "@/hooks/useWishlist"
import ProductCard from "@/components/shop/ProductCard"

export default function Wishlist() {
  const { data, isPending, isError, refetch } = useWishlist()

  return (
    <section className="mx-auto max-w-7xl px-6 py-14">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Saved</p>
        <h1 className="mt-2 font-display text-5xl text-charcoal">Your wishlist</h1>
      </div>

      {isPending ? (
        <p className="py-20 text-center text-stone">Loading...</p>
      ) : isError ? (
        <div className="py-20 text-center">
          <p className="text-charcoal">We could not load your wishlist.</p>
          <button
            onClick={() => refetch()}
            className="mt-6 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
          >
            Try again
          </button>
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <Heart size={36} strokeWidth={1.2} className="text-sand" />
          <p className="font-display text-3xl text-charcoal">Nothing saved yet</p>
          <p className="text-sm text-stone">Tap the heart on any product to save it here.</p>
          <Link
            to="/shop"
            className="bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
          >
            Browse the collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
          {data.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  )
}