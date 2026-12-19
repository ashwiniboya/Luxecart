import { useSyncExternalStore } from "react"

let open = false
const listeners = new Set()

function emit() {
  listeners.forEach((listener) => listener())
}

export function setCartDrawerOpen(value) {
  open = value
  emit()
}

export function openCartDrawer() {
  setCartDrawerOpen(true)
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useCartDrawerOpen() {
  return useSyncExternalStore(subscribe, () => open)
}