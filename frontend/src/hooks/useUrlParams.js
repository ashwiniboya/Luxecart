import { useSearchParams } from "react-router-dom"

export function useUrlParams() {
  const [params, setParams] = useSearchParams()

  const get = (key, fallback = "") => params.get(key) || fallback

  const set = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value == null || value === false) next.delete(key)
      else next.set(key, String(value))
    })
    if (!("page" in changes)) next.delete("page") // any filter change goes back to page 1
    setParams(next)
  }

  return { get, set, page: Number(params.get("page")) || 1 }
}