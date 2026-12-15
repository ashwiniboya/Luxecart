import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { getCategories } from "@/services/catalog"

export default function CategoryGrid() {
  const { data, isError } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 5 * 60 * 1000,
  })

  if (isError || !data?.length) return null

  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Browse</p>
        <h2 className="mt-2 font-display text-4xl text-charcoal">Shop by category</h2>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {data.map((c) => (
          <Link
            key={c.id}
            to={`/shop?category=${c.slug}`}
            className="group relative flex aspect-[3/4] items-end overflow-hidden bg-cream"
          >
            {c.image_url && (
              <img
                src={c.image_url}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            )}
            <span className="relative w-full bg-ivory/90 px-4 py-3 text-center text-xs uppercase tracking-[0.2em] text-charcoal transition-colors group-hover:text-gold">
              {c.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}