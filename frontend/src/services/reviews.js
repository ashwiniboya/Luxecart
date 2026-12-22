import { api } from "@/services/api"

export const getReviews = (slug, page = 1) =>
  api(`/products/${encodeURIComponent(slug)}/reviews?page=${page}&page_size=5`, { auth: false })

export const getMyReview = (slug) => api(`/products/${encodeURIComponent(slug)}/reviews/mine`)

export const saveMyReview = (slug, body) =>
  api(`/products/${encodeURIComponent(slug)}/reviews/mine`, { method: "PUT", body })

export const deleteMyReview = (slug) =>
  api(`/products/${encodeURIComponent(slug)}/reviews/mine`, { method: "DELETE" })