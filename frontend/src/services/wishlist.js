import { api } from "@/services/api"

export const getWishlist = () => api("/wishlist")
export const addToWishlist = (productId) => api(`/wishlist/${productId}`, { method: "POST" })
export const removeFromWishlist = (productId) => api(`/wishlist/${productId}`, { method: "DELETE" })