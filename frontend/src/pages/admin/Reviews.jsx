import { useState } from "react"
import { Link } from "react-router-dom"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Star } from "lucide-react"
import { deleteAdminReview, getAdminReviews, setReviewApproval } from "@/services/admin"
import { useUrlParams } from "@/hooks/useUrlParams"
import Pagination from "@/components/shop/Pagination"
import { Empty, formatDateTime, linkBtn, PageHeader, QueryState } from "@/components/admin/ui"

const FILTERS = [
  { value: "all", label: "All" },
  { value: "visible", label: "Visible" },
  { value: "hidden", label: "Hidden" },
]

export default function Reviews() {
  const url = useUrlParams()
  const queryClient = useQueryClient()
  const status = url.get("status", "all")
  const [confirmId, setConfirmId] = useState(null)

  const query = useQuery({
    queryKey: ["admin-reviews", { status, page: url.page }],
    queryFn: () => getAdminReviews({ status, page: url.page, page_size: 20 }),
    placeholderData: keepPreviousData,
  })

  const refresh = () => {
    ;["admin-reviews", "reviews", "my-review", "product", "products"].forEach((key) =>
      queryClient.invalidateQueries({ queryKey: [key] })
    )
    setConfirmId(null)
  }
  const toggle = useMutation({ mutationFn: ({ id, value }) => setReviewApproval(id, value), onSuccess: refresh })
  const remove = useMutation({ mutationFn: deleteAdminReview, onSuccess: refresh })
  const error = toggle.error?.message || remove.error?.message

  return (
    <>
      <PageHeader title="Reviews" subtitle="Hide or remove reviews that break your rules." />

      <div className="mb-6 flex gap-2" role="group" aria-label="Filter by visibility">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => url.set({ status: f.value === "all" ? "" : f.value })}
            aria-pressed={status === f.value}
            className={`border px-3 py-2 text-xs uppercase tracking-[0.2em] ${
              status === f.value ? "border-charcoal bg-charcoal text-ivory" : "border-border hover:border-gold"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 text-sm text-red-700">{error}</p>}

      <QueryState query={query}>
        {(data) =>
          data.items.length === 0 ? (
            <Empty text="No reviews found." />
          ) : (
            <>
              <ul className="divide-y divide-border border-y border-border">
                {data.items.map((r) => (
                  <li key={r.id} className="py-5 text-sm">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex" aria-label={`${r.rating} out of 5`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} size={14} strokeWidth={1.5} className={i < r.rating ? "fill-gold text-gold" : "text-sand"} />
                        ))}
                      </span>
                      <Link to={`/product/${r.product_slug}`} className="text-charcoal underline underline-offset-4 hover:text-gold">
                        {r.product_name}
                      </Link>
                      <span className="text-xs text-stone">{r.author_email} | {formatDateTime(r.created_at)}</span>
                      {!r.is_approved && (
                        <span className="border border-border px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-stone">Hidden</span>
                      )}
                    </div>
                    {r.title && <p className="mt-2 font-display text-lg text-charcoal">{r.title}</p>}
                    <p className="mt-1 whitespace-pre-line break-words text-stone">{r.comment}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-5">
                      <button
                        onClick={() => toggle.mutate({ id: r.id, value: !r.is_approved })}
                        disabled={toggle.isPending}
                        className={linkBtn}
                      >
                        {r.is_approved ? "Hide" : "Show"}
                      </button>
                      {confirmId === r.id ? (
                        <span className="flex items-center gap-3 text-xs">
                          Delete for good?
                          <button onClick={() => remove.mutate(r.id)} disabled={remove.isPending} className="underline hover:text-gold">Yes</button>
                          <button onClick={() => setConfirmId(null)} className="underline hover:text-gold">No</button>
                        </span>
                      ) : (
                        <button onClick={() => setConfirmId(r.id)} className={linkBtn}>Delete</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => url.set({ status: status === "all" ? "" : status, page: p === 1 ? "" : p })} />
            </>
          )
        }
      </QueryState>
    </>
  )
}