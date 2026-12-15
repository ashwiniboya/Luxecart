import { api } from "@/services/api"

export function getCategories() {
  return api("/categories")
}

export function getProducts(filters = {}) {
  const params = new URLSearchParams()
  const { q, category, min_price, max_price, sort, collection, in_stock, page, page_size } = filters

  if (q) params.set("q", q)
  if (category) params.set("category", category)
  if (min_price) params.set("min_price", min_price)
  if (max_price) params.set("max_price", max_price)
  if (sort) params.set("sort", sort)
  if (collection) params.set("collection", collection)
  if (in_stock) params.set("in_stock", "true")
  params.set("page", String(page || 1))
  params.set("page_size", String(page_size || 12))

  return api(`/products?${params.toString()}`)
}

export function getProduct(slug) {
  return api(`/products/${encodeURIComponent(slug)}`)
}