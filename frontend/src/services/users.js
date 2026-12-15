import { api } from "@/services/api"

export const getMe = () => api("/users/me")
export const updateMe = (data) => api("/users/me", { method: "PATCH", body: data })