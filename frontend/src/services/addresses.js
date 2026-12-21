import { api } from "@/services/api"

export const getAddresses = () => api("/addresses")
export const createAddress = (body) => api("/addresses", { method: "POST", body })
export const updateAddress = (id, body) => api(`/addresses/${id}`, { method: "PUT", body })
export const deleteAddress = (id) => api(`/addresses/${id}`, { method: "DELETE" })
export const setDefaultAddress = (id) => api(`/addresses/${id}/default`, { method: "POST" })