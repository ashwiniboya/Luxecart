let loading = null

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true)
  if (loading) return loading

  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script")
    script.src = "https://checkout.razorpay.com/v1/checkout.js"
    script.onload = () => resolve(true)
    script.onerror = () => {
      loading = null
      reject(new Error("Could not load the payment window. Check your internet connection."))
    }
    document.body.appendChild(script)
  })
  return loading
}