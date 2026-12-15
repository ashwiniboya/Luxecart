import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Search, SlidersHorizontal } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { getCategories, getProducts } from "@/services/catalog"
import ProductCard from "@/components/shop/ProductCard"
import FilterPanel from "@/components/shop/FilterPanel"
import Pagination from "@/components/shop/Pagination"

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most popular" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
]

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = {
    q: searchParams.get("q") || "",
    category: searchParams.get("category") || "",
    min_price: searchParams.get("min_price") || "",
    max_price: searchParams.get("max_price") || "",
    sort: searchParams.get("sort") || "newest",
    collection: searchParams.get("collection") || "",
    in_stock: searchParams.get("in_stock") === "true",
    page: Number(searchParams.get("page")) || 1,
  }

  const [searchText, setSearchText] = useState(filters.q)
  useEffect(() => setSearchText(filters.q), [filters.q])

  // Change one or more filters. Any filter change goes back to page 1.
  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value == null || value === false) next.delete(key)
      else next.set(key, String(value))
    })
    if (!("page" in changes)) next.delete("page")
    setSearchParams(next)
  }

  const clearAll = () => setSearchParams(new URLSearchParams())

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 5 * 60 * 1000,
  })

  const productsQuery = useQuery({
    queryKey: ["products", filters],
    queryFn: () => getProducts(filters),
    placeholderData: keepPreviousData,
  })

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [filters.page])

  const categories = categoriesQuery.data || []
  const data = productsQuery.data
  const activeCategory = categories.find((c) => c.slug === filters.category)

  const heading = filters.collection === "trending"
    ? "Trending"
    : activeCategory?.name || "The Collection"

  const panel = (
    <FilterPanel
      categories={categories}
      filters={filters}
      onChange={updateParams}
      onClear={clearAll}
    />
  )

  return (
    <section className="mx-auto max-w-7xl px-6 py-14">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Shop</p>
        <h1 className="mt-2 font-display text-5xl text-charcoal">{heading}</h1>
      </div>

      {/* Search, sort and mobile filter button */}
      <div className="mb-10 flex flex-col gap-4 border-y border-border py-4 md:flex-row md:items-center md:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            updateParams({ q: searchText.trim() })
          }}
          className="flex w-full items-center border border-border bg-ivory md:max-w-sm"
        >
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="w-full bg-transparent px-4 py-2 text-sm text-charcoal outline-none"
          />
          <button type="submit" aria-label="Search" className="px-3 text-charcoal hover:text-gold">
            <Search size={18} strokeWidth={1.5} />
          </button>
        </form>

        <div className="flex items-center justify-between gap-4 md:justify-end">
          <Sheet>
            <SheetTrigger asChild>
              <button className="flex items-center gap-2 border border-border px-4 py-2 text-xs uppercase tracking-[0.2em] text-charcoal md:hidden">
                <SlidersHorizontal size={16} strokeWidth={1.5} /> Filters
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="overflow-y-auto bg-ivory p-6">
              <SheetHeader>
                <SheetTitle className="font-display text-2xl">Filters</SheetTitle>
              </SheetHeader>
              <div className="mt-6">{panel}</div>
            </SheetContent>
          </Sheet>

          <label className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-stone">
            Sort
            <select
              value={filters.sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="border border-border bg-ivory px-3 py-2 text-sm normal-case tracking-normal text-charcoal outline-none focus:border-gold"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-12 md:grid-cols-[220px_1fr]">
        <aside className="hidden md:block">{panel}</aside>

        <div>
          {productsQuery.isPending ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] bg-cream" />
                  <div className="mt-4 h-3 w-1/3 bg-cream" />
                  <div className="mt-2 h-5 w-2/3 bg-cream" />
                </div>
              ))}
            </div>
          ) : productsQuery.isError ? (
            <div className="py-20 text-center">
              <p className="text-charcoal">We could not load the products.</p>
              <p className="mt-1 text-sm text-stone">Check that the backend is running.</p>
              <button
                onClick={() => productsQuery.refetch()}
                className="mt-6 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
              >
                Try again
              </button>
            </div>
          ) : data.items.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-display text-3xl text-charcoal">No products found</p>
              <p className="mt-2 text-sm text-stone">Try different keywords or remove some filters.</p>
              <button
                onClick={clearAll}
                className="mt-6 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <p className="mb-6 text-sm text-stone">
                {data.total} {data.total === 1 ? "product" : "products"}
              </p>
              <div
                className={`grid grid-cols-2 gap-x-6 gap-y-12 transition-opacity lg:grid-cols-3 ${
                  productsQuery.isPlaceholderData ? "opacity-60" : "opacity-100"
                }`}
              >
                {data.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination
                page={data.page}
                pages={data.pages}
                onChange={(p) => updateParams({ page: p })}
              />
            </>
          )}
        </div>
      </div>
    </section>
  )
}
