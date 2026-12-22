import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Star } from "lucide-react"
import { deleteMyReview, getMyReview, getReviews, saveMyReview } from "@/services/reviews"
import Pagination from "@/components/shop/Pagination"

const schema = z.object({
  title: z.string().trim().max(100, "Keep the title under 100 characters").optional(),
  comment: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters")
    .max(2000, "Keep it under 2000 characters"),
})

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" }) : ""

function StarRow({ value, size = 16 }) {
  return (
    <span className="flex" aria-label={`Rated ${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={1.5}
          className={i < Math.round(value) ? "fill-gold text-gold" : "text-sand"}
        />
      ))}
    </span>
  )
}

function StarPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
          onClick={() => onChange(n)}
          className="p-1"
        >
          <Star
            size={26}
            strokeWidth={1.5}
            className={n <= value ? "fill-gold text-gold" : "text-sand hover:text-gold"}
          />
        </button>
      ))}
    </div>
  )
}

function ReviewForm({ initial, saving, serverError, onSubmit, onCancel }) {
  const [rating, setRating] = useState(initial.rating)
  const [ratingError, setRatingError] = useState("")
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: initial.title, comment: initial.comment },
  })

  const submit = handleSubmit((values) => {
    if (!rating) {
      setRatingError("Please choose a star rating")
      return
    }
    setRatingError("")
    onSubmit({ rating, title: values.title || null, comment: values.comment })
  })

  const field =
    "w-full border border-border bg-ivory px-4 py-3 text-sm text-charcoal outline-none focus:border-gold"

  return (
    <form onSubmit={submit} noValidate className="space-y-5 border border-border bg-cream p-6">
      <div>
        <p className="mb-2 text-xs uppercase tracking-[0.2em] text-charcoal">Your rating</p>
        <StarPicker value={rating} onChange={setRating} />
        {ratingError && <p className="mt-1 text-sm text-red-700">{ratingError}</p>}
      </div>

      <div>
        <label htmlFor="review-title" className="mb-2 block text-xs uppercase tracking-[0.2em] text-charcoal">
          Title (optional)
        </label>
        <input id="review-title" className={field} {...register("title")} />
        {errors.title && <p className="mt-1 text-sm text-red-700">{errors.title.message}</p>}
      </div>

      <div>
        <label htmlFor="review-comment" className="mb-2 block text-xs uppercase tracking-[0.2em] text-charcoal">
          Your review
        </label>
        <textarea id="review-comment" rows={5} className={field} {...register("comment")} />
        {errors.comment && <p className="mt-1 text-sm text-red-700">{errors.comment.message}</p>}
      </div>

      {serverError && <p className="text-sm text-red-700">{serverError}</p>}

      <div className="flex gap-4">
        <button
          type="submit"
          disabled={saving}
          className="bg-charcoal px-8 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold disabled:opacity-50"
        >
          {saving ? "Saving..." : "Submit review"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border border-charcoal px-8 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function ReviewSection({ slug }) {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [writing, setWriting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const reviewsQuery = useQuery({
    queryKey: ["reviews", slug, page],
    queryFn: () => getReviews(slug, page),
    placeholderData: keepPreviousData,
  })
  const mineQuery = useQuery({
    queryKey: ["my-review", slug],
    queryFn: () => getMyReview(slug),
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["reviews", slug] })
    queryClient.invalidateQueries({ queryKey: ["my-review", slug] })
    queryClient.invalidateQueries({ queryKey: ["product", slug] })
    queryClient.invalidateQueries({ queryKey: ["products"] })
  }

  const save = useMutation({
    mutationFn: (body) => saveMyReview(slug, body),
    onSuccess: () => {
      setWriting(false)
      setPage(1)
      refresh()
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteMyReview(slug),
    onSuccess: () => {
      setConfirmDelete(false)
      setPage(1)
      refresh()
    },
  })

  const data = reviewsQuery.data
  const mine = mineQuery.data
  const myReview = mine?.review

  const maxCount = data ? Math.max(1, ...data.distribution) : 1

  return (
    <section id="reviews" className="mt-24 border-t border-border pt-16">
      <h2 className="mb-10 text-center font-display text-4xl text-charcoal">Customer reviews</h2>

      {reviewsQuery.isPending ? (
        <p className="text-center text-stone">Loading reviews...</p>
      ) : reviewsQuery.isError ? (
        <div className="text-center">
          <p className="text-charcoal">We could not load the reviews.</p>
          <button
            onClick={() => reviewsQuery.refetch()}
            className="mt-4 border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid gap-12 md:grid-cols-[260px_1fr]">
          {/* Summary */}
          <div>
            {data.review_count > 0 ? (
              <>
                <p className="font-display text-6xl text-charcoal">{data.rating_avg.toFixed(1)}</p>
                <div className="mt-2">
                  <StarRow value={data.rating_avg} size={18} />
                </div>
                <p className="mt-2 text-sm text-stone">
                  Based on {data.review_count} {data.review_count === 1 ? "review" : "reviews"}
                </p>

                <ul className="mt-6 space-y-2" aria-label="Rating breakdown">
                  {[5, 4, 3, 2, 1].map((stars, i) => (
                    <li key={stars} className="flex items-center gap-3 text-xs text-stone">
                      <span className="w-10">{stars} star</span>
                      <span className="h-2 flex-1 bg-cream">
                        <span
                          className="block h-2 bg-gold"
                          style={{ width: `${(data.distribution[i] / maxCount) * 100}%` }}
                        />
                      </span>
                      <span className="w-6 text-right">{data.distribution[i]}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-stone">No reviews yet. Be the first once you have bought this.</p>
            )}
          </div>

          {/* List and my review */}
          <div className="space-y-10">
            {/* Write / edit area */}
            {mineQuery.isSuccess && (
              <div>
                {writing ? (
                  <ReviewForm
                    key={myReview?.id ?? "new"}
                    initial={{
                      rating: myReview?.rating ?? 0,
                      title: myReview?.title ?? "",
                      comment: myReview?.comment ?? "",
                    }}
                    saving={save.isPending}
                    serverError={save.error?.message}
                    onSubmit={(body) => save.mutate(body)}
                    onCancel={() => setWriting(false)}
                  />
                ) : myReview ? (
                  <div className="border border-gold/40 bg-cream p-5 text-sm">
                    <p className="mb-2 text-xs uppercase tracking-[0.2em] text-gold">Your review</p>
                    <StarRow value={myReview.rating} />
                    {myReview.title && <p className="mt-2 text-charcoal">{myReview.title}</p>}
                    <p className="mt-1 whitespace-pre-line text-stone">{myReview.comment}</p>
                    {mine.is_approved === false && (
                      <p className="mt-2 text-xs text-gold">This review is currently hidden by our team.</p>
                    )}
                    {remove.isError && <p className="mt-2 text-sm text-red-700">{remove.error.message}</p>}
                    <div className="mt-4 flex flex-wrap items-center gap-5 text-xs uppercase tracking-[0.2em]">
                      <button
                        onClick={() => setWriting(true)}
                        className="text-charcoal underline underline-offset-4 hover:text-gold"
                      >
                        Edit
                      </button>
                      {confirmDelete ? (
                        <span className="flex items-center gap-3 normal-case tracking-normal">
                          Delete your review?
                          <button
                            onClick={() => remove.mutate()}
                            disabled={remove.isPending}
                            className="underline hover:text-gold"
                          >
                            Yes
                          </button>
                          <button onClick={() => setConfirmDelete(false)} className="underline hover:text-gold">
                            No
                          </button>
                        </span>
                      ) : (
                        <button
                          onClick={() => setConfirmDelete(true)}
                          className="text-charcoal underline underline-offset-4 hover:text-gold"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ) : mine.can_review ? (
                  <button
                    onClick={() => setWriting(true)}
                    className="bg-charcoal px-8 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
                  >
                    Write a review
                  </button>
                ) : (
                  <p className="text-sm text-stone">{mine.reason}</p>
                )}
              </div>
            )}

            {/* Reviews */}
            {data.items.length > 0 && (
              <div>
                <ul className="divide-y divide-border border-y border-border">
                  {data.items.map((r) => (
                    <li key={r.id} className="py-6">
                      <div className="flex flex-wrap items-center gap-3">
                        <StarRow value={r.rating} />
                        <span className="text-sm text-charcoal">{r.author}</span>
                        <span className="text-xs text-stone">{formatDate(r.created_at)}</span>
                      </div>
                      {r.title && <p className="mt-2 font-display text-xl text-charcoal">{r.title}</p>}
                      <p className="mt-1 whitespace-pre-line text-sm text-stone">{r.comment}</p>
                    </li>
                  ))}
                </ul>
                <Pagination page={data.page} pages={data.pages} onChange={setPage} />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}