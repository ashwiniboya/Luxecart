function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const result = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push("...")
    result.push(p)
  })
  return result
}

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null

  const base = "min-w-10 border px-3 py-2 text-sm transition-colors"

  return (
    <nav aria-label="Pagination" className="mt-14 flex flex-wrap items-center justify-center gap-2">
      <button
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={`${base} border-border text-charcoal hover:border-gold disabled:opacity-40`}
      >
        Prev
      </button>

      {pageList(page, pages).map((p, i) =>
        p === "..." ? (
          <span key={`dots-${i}`} className="px-2 text-stone">...</span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${base} ${
              p === page
                ? "border-charcoal bg-charcoal text-ivory"
                : "border-border text-charcoal hover:border-gold"
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        className={`${base} border-border text-charcoal hover:border-gold disabled:opacity-40`}
      >
        Next
      </button>
    </nav>
  )
}