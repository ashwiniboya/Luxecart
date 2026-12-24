import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom"

export default function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-gold">LuxeCart</p>
      <h1 className="mt-3 font-display text-5xl text-charcoal">
        {notFound ? "Page not found" : "Something went wrong"}
      </h1>
      <p className="mt-3 max-w-md text-sm text-stone">
        {notFound
          ? "We could not find the page you were looking for."
          : "An unexpected error happened. Please try again, or go back to the store."}
      </p>
      <div className="mt-8 flex gap-4">
        <button
          onClick={() => window.location.reload()}
          className="border border-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-charcoal hover:border-gold hover:text-gold"
        >
          Reload
        </button>
        <Link
          to="/"
          className="bg-charcoal px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-gold"
        >
          Go home
        </Link>
      </div>
    </div>
  )
}