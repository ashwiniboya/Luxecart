import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { getProducts } from "@/services/catalog"
import ProductCard from "@/components/shop/ProductCard"

export default function ProductRail({ eyebrow, title, filters, viewAllTo }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["products", "rail", filters],
    queryFn: () => getProducts({ ...filters, page_size: 4 }),
    staleTime: 60 * 1000,
  })

  if (isError || (data && data.items.length === 0)) return null

  return (
    <section className="mx-auto max-w-7xl px-6 py-14">
      <div className="mb-10 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-gold">{eyebrow}</p>
          <h2 className="mt-2 font-display text-4xl text-charcoal">{title}</h2>
        </div>
        <Link
          to={viewAllTo}
          className="text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold"
        >
          View all
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
        {isPending
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] bg-cream" />
                <div className="mt-4 h-3 w-1/3 bg-cream" />
                <div className="mt-2 h-5 w-2/3 bg-cream" />
              </div>
            ))
          : data.items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  )
}