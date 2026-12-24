import { supabase } from "@/lib/supabaseClient"
import { api, ApiError } from "@/services/api"

const qs = (obj = {}) => {
  const params = new URLSearchParams()
  Object.entries(obj).forEach(([key, value]) => {
    if (value !== "" && value != null && value !== false) params.set(key, String(value))
  })
  const text = params.toString()
  return text ? `?${text}` : ""
}

export const getStats = () => api("/admin/stats")

export const getAdminCategories = () => api("/admin/categories")
export const createCategory = (body) => api("/admin/categories", { method: "POST", body })
export const updateCategory = (id, body) => api(`/admin/categories/${id}`, { method: "PUT", body })
export const deleteCategory = (id) => api(`/admin/categories/${id}`, { method: "DELETE" })

export const getAdminProducts = (filters) => api(`/admin/products${qs(filters)}`)
export const getAdminProduct = (id) => api(`/admin/products/${id}`)
export const createProduct = (body) => api("/admin/products", { method: "POST", body })
export const updateProduct = (id, body) => api(`/admin/products/${id}`, { method: "PUT", body })
export const archiveProduct = (id) => api(`/admin/products/${id}`, { method: "DELETE" })

export const getInventory = (filters) => api(`/admin/inventory${qs(filters)}`)
export const updateStock = (variantId, stock_quantity) =>
  api(`/admin/inventory/${variantId}`, { method: "PATCH", body: { stock_quantity } })

export const getAdminOrders = (filters) => api(`/admin/orders${qs(filters)}`)
export const getAdminOrder = (id) => api(`/admin/orders/${id}`)
export const updateOrderStatus = (id, body) =>
  api(`/admin/orders/${id}/status`, { method: "PATCH", body })

export const getCustomers = (filters) => api(`/admin/customers${qs(filters)}`)

export const getAdminReviews = (filters) => api(`/admin/reviews${qs(filters)}`)
export const setReviewApproval = (id, is_approved) =>
  api(`/admin/reviews/${id}`, { method: "PATCH", body: { is_approved } })
export const deleteAdminReview = (id) => api(`/admin/reviews/${id}`, { method: "DELETE" })

// File uploads cannot use api(): the browser must set the multipart header itself
export async function uploadProductImage(file) {
  const { data } = await supabase.auth.getSession()
  const form = new FormData()
  form.append("file", file)

  const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/uploads/product-image`, {
    method: "POST",
    headers: { Authorization: `Bearer ${data.session?.access_token}` },
    body: form,
  })

  if (!res.ok) {
    let message = "Upload failed. Please try again."
    try {
      const body = await res.json()
      if (typeof body.detail === "string") message = body.detail
    } catch {
      /* no JSON body */
    }
    throw new ApiError(message, res.status)
  }
  return res.json()
}