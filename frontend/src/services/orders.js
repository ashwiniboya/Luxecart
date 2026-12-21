import { api } from "@/services/api"

export const getShippingMethods = () => api("/checkout/shipping-methods", { auth: false })

export const getQuote = ({ shipping_method_id, coupon_code }) =>
  api("/checkout/quote", {
    method: "POST",
    body: { shipping_method_id, coupon_code: coupon_code || null },
  })

export const createOrder = (body) => api("/orders", { method: "POST", body })
export const getOrder = (id) => api(`/orders/${id}`)
export const cancelOrder = (id) => api(`/orders/${id}/cancel`, { method: "POST" })

export const createPayment = (orderId) =>
  api("/payments/razorpay/create", { method: "POST", body: { order_id: orderId } })

export const verifyPayment = (body) =>
  api("/payments/razorpay/verify", { method: "POST", body })
export const getOrders = (page = 1) => api(`/orders?page=${page}&page_size=10`)