import { api } from "@/services/api"

export const getCart = () => api("/cart")

export const addCartItem = ({ variant_id, quantity }) =>
  api("/cart/items", { method: "POST", body: { variant_id, quantity } })

export const updateCartItem = (itemId, quantity) =>
  api(`/cart/items/${itemId}`, { method: "PATCH", body: { quantity } })

export const removeCartItem = (itemId) => api(`/cart/items/${itemId}`, { method: "DELETE" })