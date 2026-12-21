import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/context/AuthContext"
import { useCart } from "@/hooks/useCart"
import { useRazorpayPayment } from "@/hooks/useRazorpayPayment"
import { createOrder, getQuote, getShippingMethods } from "@/services/orders"
import { formatPrice } from "@/lib/format"
import TextField from "@/components/auth/TextField"
import { useAddresses } from "@/hooks/useAddresses"
import { createAddress } from "@/services/addresses"

const phoneDigits = (v) => v.replace(/[\s-]/g, "").replace(/^\+91/, "")

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name"),
  phone: z.string().refine((v) => /^[6-9]\d{9}$/.test(phoneDigits(v)), "Enter a valid 10-digit mobile number"),
  line1: z.string().trim().min(3, "Enter your address"),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter your city"),
  state: z.string().trim().min(2, "Enter your state"),
  postal_code: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
})

export default function Checkout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { profile } = useAuth()
  const { data: cart, isPending: cartLoading, isError: cartError } = useCart()
  const { pay, paying, error: payError } = useRazorpayPayment()

  const [orderId, setOrderId] = useState(null)
  const [chosenMethod, setChosenMethod] = useState(null)
  const [couponInput, setCouponInput] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState("")
  const [submitError, setSubmitError] = useState("")

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { full_name: profile?.full_name ?? "", phone: profile?.phone ?? "", line2: "" },
  })

  // Saved addresses (all hooks stay above every early return)
  const addressesQuery = useAddresses()
  const savedAddresses = addressesQuery.data ?? []
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [saveAddress, setSaveAddress] = useState(false)
  const [prefilled, setPrefilled] = useState(false)

  const fillFrom = (a) => {
    setSelectedAddressId(a.id)
    reset({
      full_name: a.full_name,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2 ?? "",
      city: a.city,
      state: a.state,
      postal_code: a.postal_code,
    })
  }

  const clearAddress = () => {
    setSelectedAddressId(null)
    reset({
      full_name: profile?.full_name ?? "",
      phone: profile?.phone ?? "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      postal_code: "",
    })
  }

  // Pre-fill the default saved address once
  useEffect(() => {
    if (prefilled || !addressesQuery.data) return
    const def = addressesQuery.data.find((a) => a.is_default)
    if (def) fillFrom(def)
    setPrefilled(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addressesQuery.data, prefilled])

  const methodsQuery = useQuery({
    queryKey: ["shipping-methods"],
    queryFn: getShippingMethods,
    staleTime: 5 * 60 * 1000,
  })
  const methods = methodsQuery.data ?? []
  const methodId = chosenMethod ?? methods[0]?.id

  const hasItems = !!cart && cart.items.length > 0
  const hasIssue = hasItems && cart.items.some((i) => !i.available)

  const quoteQuery = useQuery({
    queryKey: ["quote", methodId, appliedCoupon, cart?.subtotal, cart?.item_count],
    queryFn: () => getQuote({ shipping_method_id: methodId, coupon_code: appliedCoupon }),
    enabled: !!methodId && hasItems && !orderId,
    retry: false,
    placeholderData: keepPreviousData,
  })
  const quote = quoteQuery.data
  const quoteError = quoteQuery.isError ? quoteQuery.error.message : ""

  const goToOrder = (id) => navigate(`/orders/${id}`, { replace: true })

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError("")
    try {
      const order = await createOrder({
        shipping: { ...values, line2: values.line2 || null, country: "India" },
        shipping_method_id: methodId,
        coupon_code: appliedCoupon || null,
      })
      setOrderId(order.id)
      if (saveAddress && !selectedAddressId) {
        try {
          await createAddress({ ...values, line2: values.line2 || null, country: "India" })
          queryClient.invalidateQueries({ queryKey: ["addresses"] })
        } catch {
          /* saving the address is optional, so ignore a failure */
        }
      }
      queryClient.invalidateQueries({ queryKey: ["cart"] })
      await pay(order.id, { onPaid: () => goToOrder(order.id) })
    } catch (err) {
      setSubmitError(err.message)
    }
  })

  const applyCoupon = () => setAppliedCoupon(couponInput.trim().toUpperCase())
  const removeCoupon = () => {
    setCouponInput("")
    setAppliedCoupon("")
  }

  // The order exists. Only the payment is left.
  if (orderId) {
    return (
      <section className="mx-auto max-w-xl px-6 py-20 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Almost done</p>
        <h1 className="mt-2 font-display text-5xl text-charcoal">Complete your payment</h1>
        <p className="mt-4 text-stone">
          Your order is created and your items are reserved. Finish the payment to confirm it.
        </p>
        {payError && <p className="mt-6 text-sm text-red-700">{payError}</p>}
        <button
          onClick={() => pay(orderId, { onPaid: () => goToOrder(orderId) })}
          disabled={paying}
          className="mt-8 bg-charcoal px-10 py-4 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold disabled:opacity-50"
        >
          {paying ? "Opening payment..." : "Pay now"}
        </button>
        <div className="mt-6">
          <Link
            to={`/orders/${orderId}`}
            className="text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold"
          >
            View order
          </Link>
        </div>
      </section>
    )
  }

  if (cartLoading) return <p className="py-24 text-center text-stone">Loading...</p>
  if (cartError) return <p className="py-24 text-center text-stone">We could not load your cart.</p>
  if (!hasItems) {
    return (
      <section className="px-6 py-24 text-center">
        <p className="font-display text-4xl text-charcoal">Your cart is empty</p>
        <Link
          to="/shop"
          className="mt-8 inline-block bg-charcoal px-8 py-4 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
        >
          Continue shopping
        </Link>
      </section>
    )
  }

  const couponError = appliedCoupon && quoteError ? quoteError : ""
  const otherError = !appliedCoupon && quoteError ? quoteError : ""
  const canPay = !!quote && !quoteQuery.isError && !quoteQuery.isFetching && !hasIssue && !isSubmitting

  return (
    <section className="mx-auto max-w-6xl px-6 py-14">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Checkout</p>
        <h1 className="mt-2 font-display text-5xl text-charcoal">Secure checkout</h1>
      </div>

      <form onSubmit={onSubmit} noValidate className="grid gap-12 lg:grid-cols-[1fr_380px]">
        <div className="space-y-12">
          {/* 1. Address */}
          <div>
            <h2 className="mb-6 font-display text-2xl text-charcoal">1. Shipping address</h2>

            {savedAddresses.length > 0 && (
              <div className="mb-8">
                <p className="mb-3 text-xs uppercase tracking-[0.2em] text-charcoal">Your saved addresses</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {savedAddresses.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => fillFrom(a)}
                      aria-pressed={selectedAddressId === a.id}
                      className={`border p-4 text-left text-sm transition-colors ${
                        selectedAddressId === a.id ? "border-charcoal bg-cream" : "border-border hover:border-gold"
                      }`}
                    >
                      <span className="block text-charcoal">{a.full_name}</span>
                      <span className="block text-stone">{a.line1}, {a.city} {a.postal_code}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearAddress}
                  className="mt-3 text-xs uppercase tracking-[0.2em] text-charcoal underline underline-offset-4 hover:text-gold"
                >
                  Use a new address
                </button>
              </div>
            )}

            <div className="grid gap-6 sm:grid-cols-2">
              <TextField label="Full name" autoComplete="name" error={errors.full_name?.message} {...register("full_name")} />
              <TextField label="Mobile number" type="tel" autoComplete="tel" error={errors.phone?.message} {...register("phone")} />
              <div className="sm:col-span-2">
                <TextField label="Address line 1" autoComplete="address-line1" error={errors.line1?.message} {...register("line1")} />
              </div>
              <div className="sm:col-span-2">
                <TextField label="Address line 2 (optional)" autoComplete="address-line2" error={errors.line2?.message} {...register("line2")} />
              </div>
              <TextField label="City" autoComplete="address-level2" error={errors.city?.message} {...register("city")} />
              <TextField label="State" autoComplete="address-level1" error={errors.state?.message} {...register("state")} />
              <TextField label="PIN code" inputMode="numeric" autoComplete="postal-code" error={errors.postal_code?.message} {...register("postal_code")} />
              <p className="self-end pb-2 text-sm text-stone">Country: India</p>
            </div>

            {!selectedAddressId && (
              <label className="mt-6 flex cursor-pointer items-center gap-3 text-sm text-charcoal">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="h-4 w-4 accent-[#b08d57]"
                />
                Save this address for next time
              </label>
            )}
          </div>

          {/* 2. Delivery */}
          <div>
            <h2 className="mb-6 font-display text-2xl text-charcoal">2. Delivery method</h2>
            {methodsQuery.isPending ? (
              <p className="text-sm text-stone">Loading...</p>
            ) : methodsQuery.isError ? (
              <p className="text-sm text-red-700">We could not load delivery options.</p>
            ) : (
              <div className="space-y-3">
                {methods.map((m) => (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center justify-between gap-4 border p-4 ${
                      m.id === methodId ? "border-charcoal bg-cream" : "border-border"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping_method"
                        checked={m.id === methodId}
                        onChange={() => setChosenMethod(m.id)}
                        className="accent-[#b08d57]"
                      />
                      <span>
                        <span className="block text-sm text-charcoal">{m.name}</span>
                        <span className="block text-xs text-stone">
                          {m.estimated_days_min && m.estimated_days_max
                            ? `${m.estimated_days_min} to ${m.estimated_days_max} days`
                            : m.description}
                        </span>
                      </span>
                    </span>
                    <span className="text-sm text-charcoal">{formatPrice(m.price)}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* 3. Payment */}
          <div>
            <h2 className="mb-3 font-display text-2xl text-charcoal">3. Payment</h2>
            <p className="text-sm text-stone">
              You will choose how to pay (UPI, card, netbanking or wallet) in a secure Razorpay
              window after you place the order. This store is in test mode, so no real money moves.
            </p>
          </div>
        </div>

        {/* Summary */}
        <aside className="h-fit space-y-5 bg-cream p-6">
          <h2 className="font-display text-2xl text-charcoal">Order summary</h2>

          <ul className="space-y-4">
            {cart.items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <div className="h-16 w-14 shrink-0 overflow-hidden bg-beige">
                  {item.image_url && <img src={item.image_url} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate text-charcoal">{item.name}</p>
                  <p className="text-xs text-stone">{item.variant_label} x {item.quantity}</p>
                  {item.issue && <p className="text-xs text-gold">{item.issue}</p>}
                </div>
                <p className="text-sm text-charcoal">{formatPrice(item.line_total)}</p>
              </li>
            ))}
          </ul>

          {hasIssue && (
            <p className="text-sm text-gold">
              Some items are unavailable.{" "}
              <Link to="/cart" className="underline">Fix your cart</Link>
            </p>
          )}

          {/* Coupon */}
          <div>
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code"
                aria-label="Coupon code"
                className="w-full border border-border bg-ivory px-3 py-2 text-sm uppercase outline-none focus:border-gold"
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={!couponInput.trim()}
                className="border border-charcoal px-4 text-xs uppercase tracking-[0.2em] hover:border-gold hover:text-gold disabled:opacity-40"
              >
                Apply
              </button>
            </div>
            {couponError && <p className="mt-2 text-xs text-red-700">{couponError}</p>}
            {appliedCoupon && !quoteError && quote?.coupon_code && (
              <p className="mt-2 text-xs text-gold">
                Code {quote.coupon_code} applied.{" "}
                <button type="button" onClick={removeCoupon} className="underline">Remove</button>
              </p>
            )}
            {couponError && (
              <button type="button" onClick={removeCoupon} className="mt-1 text-xs underline">
                Remove code
              </button>
            )}
          </div>

          {/* Totals */}
          <div className="space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-charcoal">
              <span>Subtotal</span>
              <span>{quote ? formatPrice(quote.subtotal) : "..."}</span>
            </div>
            {quote?.discount_amount > 0 && (
              <div className="flex justify-between text-gold">
                <span>Coupon discount</span>
                <span>-{formatPrice(quote.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-charcoal">
              <span>Shipping</span>
              <span>{quote ? formatPrice(quote.shipping_amount) : "..."}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-lg text-charcoal">
              <span>Total</span>
              <span>{quote ? formatPrice(quote.total) : "..."}</span>
            </div>
          </div>

          {otherError && <p className="text-sm text-red-700">{otherError}</p>}
          {submitError && <p className="text-sm text-red-700">{submitError}</p>}

          <button
            type="submit"
            disabled={!canPay}
            className="w-full bg-charcoal px-6 py-4 text-xs uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Placing order..." : quote ? `Place order and pay ${formatPrice(quote.total)}` : "Place order"}
          </button>
        </aside>
      </form>
    </section>
  )
}