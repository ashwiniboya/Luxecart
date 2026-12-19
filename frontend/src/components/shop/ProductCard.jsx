import { Link } from "react-router-dom"
import { motion } from "motion/react"
import { Heart } from "lucide-react"
import { formatPrice } from "@/lib/format"
import { useWishlistToggle } from "@/hooks/useWishlist"

export default function ProductCard({ product }) {
  const {
    id,
    name,
    slug,
    brand,
    category,
    primary_image_url,
    secondary_image_url,
    base_price,
    final_price,
    discount_percent,
    in_stock,
  } = product

  const wishlist = useWishlistToggle()
  const saved = wishlist.has(id)

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4 }}
      className="group relative"
    >
      <button
        onClick={() => wishlist.toggle(id)}
        disabled={wishlist.isPending}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
        className="absolute right-3 top-3 z-10 bg-ivory/90 p-2 text-charcoal transition-colors hover:text-gold"
      >
        <Heart size={16} strokeWidth={1.5} className={saved ? "fill-gold text-gold" : ""} />
      </button>

      <Link to={`/product/${slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-cream">
          {primary_image_url && (
            <img
              src={primary_image_url}
              alt={name}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}
          {secondary_image_url && (
            <img
              src={secondary_image_url}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}

          {discount_percent > 0 && (
            <span className="absolute left-3 top-3 bg-charcoal px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-ivory">
              -{Math.round(discount_percent)}%
            </span>
          )}
          {!in_stock && (
            <span className="absolute bottom-3 left-3 bg-ivory/90 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-stone">
              Out of stock
            </span>
          )}
        </div>

        <div className="mt-4 space-y-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-stone">
            {brand || category?.name}
          </p>
          <h3 className="font-display text-xl leading-snug text-charcoal">{name}</h3>
          <p className="text-sm text-charcoal">
            {formatPrice(final_price)}
            {discount_percent > 0 && (
              <span className="ml-2 text-stone line-through">{formatPrice(base_price)}</span>
            )}
          </p>
        </div>
      </Link>
    </motion.article>
  )
}