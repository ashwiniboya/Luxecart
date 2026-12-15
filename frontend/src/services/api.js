import { supabase } from "@/lib/supabaseClient"

const BASE_URL = import.meta.env.VITE_API_URL

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" }

  if (auth) {
    const { data } = await supabase.auth.getSession()
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    let message = "Something went wrong. Please try again."
    try {
      const data = await res.json()
      message = typeof data.detail === "string" ? data.detail : "Please check the fields and try again."
    } catch {
      /* response had no JSON body */
    }
    throw new ApiError(message, res.status)
  }

  return res.status === 204 ? null : res.json()
}