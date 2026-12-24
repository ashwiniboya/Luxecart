import { useEffect, useRef } from "react"
import { useLocation } from "react-router-dom"

const SUFFIX = "LuxeCart"

// null means "the page sets its own title" (product pages use the product name)
const TITLES = [
  [/^\/$/, "LuxeCart | Shop Beyond Ordinary"],
  [/^\/login$/, `Log in | ${SUFFIX}`],
  [/^\/register$/, `Register | ${SUFFIX}`],
  [/^\/forgot-password$/, `Forgot password | ${SUFFIX}`],
  [/^\/reset-password$/, `Reset password | ${SUFFIX}`],
  [/^\/verify-email$/, `Verify email | ${SUFFIX}`],
  [/^\/shop$/, `Shop | ${SUFFIX}`],
  [/^\/product\/[^/]+\/reviews$/, `Reviews | ${SUFFIX}`],
  [/^\/product\/[^/]+$/, null],
  [/^\/cart$/, `Cart | ${SUFFIX}`],
  [/^\/wishlist$/, `Wishlist | ${SUFFIX}`],
  [/^\/checkout$/, `Checkout | ${SUFFIX}`],
  [/^\/orders\/[^/]+$/, `Your order | ${SUFFIX}`],
  [/^\/account\/profile$/, `Profile | ${SUFFIX}`],
  [/^\/account\/addresses$/, `Addresses | ${SUFFIX}`],
  [/^\/account\/orders$/, `My orders | ${SUFFIX}`],
  [/^\/admin/, `Admin | ${SUFFIX}`],
]

function titleFor(pathname) {
  const match = TITLES.find(([pattern]) => pattern.test(pathname))
  return match ? match[1] : `${SUFFIX} | Shop Beyond Ordinary`
}

export default function RouteEffects() {
  const { pathname } = useLocation()
  const first = useRef(true)

  useEffect(() => {
    const title = titleFor(pathname)
    if (title) document.title = title
  }, [pathname])

  useEffect(() => {
    // Skip the very first load: the browser already starts at the top
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo(0, 0)
    document.getElementById("main")?.focus({ preventScroll: true })
  }, [pathname])

  return null
}