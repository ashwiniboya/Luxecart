import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Heart, Minus, Plus, Star } from "lucide-react"
import { getProduct } from "@/services/catalog"
import { formatPrice } from "@/lib/format"
import { openCartDrawer } from "@/lib/cartDrawer"
import { useAddToCart } from "@/hooks/useCart"
import { useWishlistToggle } from "@/hooks/useWishlist"
import ProductGallery from "@/components/product/ProductGallery"
import ProductCard from "@/components/shop/ProductCard"
import ReviewSection from "@/components/product/ReviewSection"
import { useDocumentTitle } from "@/hooks/useDocumentTitle"

function variantLabel(v) {
  return [v.size, v.color].filter(Boolean).join(" / ") || "Standard"
}

function Stars({ value }) {
  return (
    <span className="flex" aria-label={`Rated ${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={16}
          strokeWidth={1.5}
          className={i < Math.round(value) ? "fill-gold text-gold" : "text-sand"}
        />
      ))}
    </span>
  )
}

function ProductView({ product }) {
    useDocumentTitle(product.name)
  const firstInStock = product.variants.find((v) => v.stock_quantity > 0) ?? product.variants[0]
  const [variantId, setVariantId] = useState(firstInStock?.id)
  const [quantity, setQuantity] = useState(1)
  const [notice, setNotice] = useState("")

  const addToCart = useAddToCart()
  const wishlist = useWishlistToggle()
  const saved = wishlist.has(product.id)

  const variant = product.variants.find((v) => v.id === variantId)
  const stock = variant?.stock_quantity ?? 0
  const maxQty = Math.min(stock, 10)
  const unitPrice = variant?.final_price ?? product.final_price
  const originalPrice = variant?.price ?? product.base_price

  const pickVariant = (v) => {
    setVariantId(v.id)
    setQuantity(1)
    setNotice("")
  }

  const handleAdd = () => {
    setNotice("")
    addToCart.mutate(
      { variant_id: variantId, quantity },
      {
        onSuccess: () => openCartDrawer(),
        onError: (err) => setNotice(err.message),
      }
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <nav className="mb-8 text-xs uppercase tracking-[0.2em] text-stone">
        <Link to="/shop" className="hover:text-charcoal">Shop</Link>
        {product.category && (
          <>
            {" / "}
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-charcoal">
              {product.category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-12 md:grid-cols-2">
        <ProductGallery images={product.images} name={product.name} />

        <div>
          {product.brand && (
            <p className="text-xs uppercase tracking-[0.3em] text-gold">{product.brand}</p>
          )}
          <h1 className="mt-2 font-display text-4xl text-charcoal md:text-5xl">{product.name}</h1>

          <div className="mt-4 flex items-center gap-3 text-sm text-stone">
            {product.review_count > 0 ? (
              <>
                <Stars value={product.rating_avg} />
                <span>
                  {product.rating_avg.toFixed(1)} ({product.review_count}{" "}
                  {product.review_count === 1 ? "review" : "reviews"})
                </span>
              </>
            ) : (
              <span>No reviews yet</span>
            )}
          </div>

          <p className="mt-6 text-2xl text-charcoal">
            {formatPrice(unitPrice)}
            {product.discount_percent > 0 && (
              <>
                <span className="ml-3 text-base text-stone line-through">
                  {formatPrice(originalPrice)}
                </span>
                <span className="ml-3 bg-charcoal px-2 py-1 align-middle text-[10px] uppercase tracking-[0.2em] text-ivory">
                  -{Math.round(product.discount_percent)}%
                </span>
              </>
            )}
          </p>

          {product.description && (
            <p className="mt-6 whitespace-pre-line text-stone">{product.description}</p>
          )}

          {/* Variants */}
          <div className="mt-8">
            <p className="mb-3 text-xs uppercase tracking-[0.2em] text-charcoal">Option</p>
            <div className="flex flex-wrap gap-3">
              {product.variants.map((v) => {
                const soldOut = v.stock_quantity === 0
                return (
                  <button
                    key={v.id}
                    onClick={() => pickVariant(v)}
                    disabled={soldOut}
                    aria-pressed={v.id === variantId}
                    className={`min-w-14 border px-4 py-2 text-sm transition-colors ${
                      v.id === variantId
                        ? "border-charcoal bg-charcoal text-ivory"
                        : "border-border text-charcoal hover:border-gold"
                    } ${soldOut ? "cursor-not-allowed text-stone line-through opacity-40" : ""}`}
                  >
                    {variantLabel(v)}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Stock */}
          <p className="mt-5 text-sm">
            {stock === 0 ? (
              <span className="text-stone">Out of stock</span>
            ) : stock <= 5 ? (
              <span className="text-gold">Only {stock} left</span>
            ) : (
              <span className="text-stone">In stock</span>
            )}
          </p>

          {/* Quantity + actions */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="flex items-center border border-border">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || stock === 0}
                aria-label="Decrease quantity"
                className="p-3 hover:text-gold disabled:opacity-40"
              >
                <Minus size={16} />
              </button>
              <span className="w-10 text-center text-sm" aria-live="polite">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty || stock === 0}
                aria-label="Increase quantity"
                className="p-3 hover:text-gold disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              disabled={stock === 0 || addToCart.isPending}
              onClick={handleAdd}
              className="flex-1 bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-40"
            >
              {stock === 0 ? "Out of stock" : addToCart.isPending ? "Adding..." : "Add to cart"}
            </button>

            <button
              onClick={() => wishlist.toggle(product.id)}
              disabled={wishlist.isPending}
              aria-pressed={saved}
              aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
              className="border border-border p-4 text-charcoal transition-colors hover:border-gold hover:text-gold"
            >
              <Heart size={18} strokeWidth={1.5} className={saved ? "fill-gold text-gold" : ""} />
            </button>
          </div>

          {notice && <p className="mt-4 text-sm text-red-700">{notice}</p>}

          {variant && <p className="mt-8 text-xs text-stone">SKU: {variant.sku}</p>}
        </div>
      </div>
             <ReviewSection slug={product.slug} />
      {product.related.length > 0 && (
        <section className="mt-24">
          <h2 className="mb-10 text-center font-display text-4xl text-charcoal">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
            {product.related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default function ProductDetail() {
  const { slug } = useParams()

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProduct(slug),
    retry: (count, err) => err?.status !== 404 && count < 2,
  })

  if (isPending) {
    return (
      <div className="mx-auto grid max-w-7xl animate-pulse gap-12 px-6 py-12 md:grid-cols-2">
        <div className="aspect-[3/4] bg-cream" />
        <div className="space-y-4">
          <div className="h-3 w-1/4 bg-cream" />
          <div className="h-10 w-2/3 bg-cream" />
          <div className="h-6 w-1/4 bg-cream" />
          <div className="h-24 w-full bg-cream" />
        </div>
      </div>
    )
  }

  if (isError) {
    const notFound = error?.status === 404
    return (
      <div className="px-6 py-24 text-center">
        <p className="font-display text-4xl text-charcoal">
          {notFound ? "Product not found" : "We could not load this product"}
        </p>
        <p className="mt-2 text-sm text-stone">
          {notFound ? "It may have been removed." : "Check that the backend is running."}
        </p>
        <div className="mt-8 flex justify-center gap-4">
          {!notFound && (
            <button
              onClick={() => refetch()}
              className="border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
            >
              Try again
            </button>
          )}
          <Link
            to="/shop"
            className="bg-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
          >
            Back to shop
          </Link>
        </div>
      </div>
    )
  }

  return <ProductView key={data.id} product={data} />
}