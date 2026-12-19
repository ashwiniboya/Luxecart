import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { loadRazorpay } from "@/lib/razorpay"
import { createPayment, verifyPayment } from "@/services/orders"

export function useRazorpayPayment() {
  const queryClient = useQueryClient()
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState("")

  const pay = async (orderId, { onPaid, onDismiss } = {}) => {
    setError("")
    setPaying(true)
    try {
      await loadRazorpay()
      const p = await createPayment(orderId)

      await new Promise((resolve) => {
        let finished = false

        const rzp = new window.Razorpay({
          key: p.key_id,
          amount: p.amount,
          currency: p.currency,
          order_id: p.razorpay_order_id,
          name: "LuxeCart",
          description: `Order ${p.order_number}`,
          prefill: p.prefill,
          theme: { color: "#b08d57" },
          handler: async (response) => {
            finished = true
            try {
              await verifyPayment({
                order_id: orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              })
              queryClient.invalidateQueries({ queryKey: ["order", orderId] })
              onPaid?.()
            } catch (err) {
              setError(
                `We could not confirm your payment: ${err.message} If money was deducted, do not pay again. Contact support with your order number.`
              )
            }
            resolve()
          },
          modal: {
            ondismiss: () => {
              if (!finished) onDismiss?.()
              resolve()
            },
          },
        })

        rzp.on("payment.failed", (r) =>
          setError(r.error?.description || "Payment failed. Please try again.")
        )
        rzp.open()
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setPaying(false)
    }
  }

  return { pay, paying, error }
}