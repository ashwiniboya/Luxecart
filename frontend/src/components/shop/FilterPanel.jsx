import { useEffect, useState } from "react"

export default function FilterPanel({ categories, filters, onChange, onClear }) {
  const [minPrice, setMinPrice] = useState(filters.min_price)
  const [maxPrice, setMaxPrice] = useState(filters.max_price)

  useEffect(() => {
    setMinPrice(filters.min_price)
    setMaxPrice(filters.max_price)
  }, [filters.min_price, filters.max_price])

  const applyPrice = (e) => {
    e.preventDefault()
    onChange({ min_price: minPrice, max_price: maxPrice })
  }

  const inputClass =
    "w-full border border-border bg-ivory px-3 py-2 text-sm text-charcoal outline-none focus:border-gold"

  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 text-xs uppercase tracking-[0.2em] text-charcoal">Category</h3>
        <ul className="space-y-2 text-sm">
          <li>
            <button
              onClick={() => onChange({ category: "" })}
              className={!filters.category ? "text-gold" : "text-stone hover:text-charcoal"}
            >
              All
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => onChange({ category: c.slug })}
                className={filters.category === c.slug ? "text-gold" : "text-stone hover:text-charcoal"}
              >
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={applyPrice}>
        <h3 className="mb-3 text-xs uppercase tracking-[0.2em] text-charcoal">Price (Rs.)</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className={inputClass}
          />
          <span className="text-stone">-</span>
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          className="mt-3 w-full border border-charcoal px-4 py-2 text-xs uppercase tracking-[0.2em] text-charcoal hover:border-gold hover:text-gold"
        >
          Apply
        </button>
      </form>

      <label className="flex cursor-pointer items-center gap-3 text-sm text-charcoal">
        <input
          type="checkbox"
          checked={filters.in_stock}
          onChange={(e) => onChange({ in_stock: e.target.checked })}
          className="h-4 w-4 accent-[#b08d57]"
        />
        In stock only
      </label>

      <button onClick={onClear} className="text-xs uppercase tracking-[0.2em] text-stone underline hover:text-charcoal">
        Clear all filters
      </button>
    </div>
  )
}