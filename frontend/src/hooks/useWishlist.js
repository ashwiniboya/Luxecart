import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/context/AuthContext"
import { addToWishlist, getWishlist, removeFromWishlist } from "@/services/wishlist"

export function useWishlist() {
  const { session } = useAuth()
  return useQuery({ queryKey: ["wishlist"], queryFn: getWishlist, enabled: !!session })
}

export function useWishlistToggle() {
  const queryClient = useQueryClient()
  const { data } = useWishlist()
  const ids = new Set((data || []).map((p) => p.id))

  const onSuccess = (list) => queryClient.setQueryData(["wishlist"], list)
  const add = useMutation({ mutationFn: addToWishlist, onSuccess })
  const remove = useMutation({ mutationFn: removeFromWishlist, onSuccess })

  return {
    has: (productId) => ids.has(productId),
    toggle: (productId) => (ids.has(productId) ? remove.mutate(productId) : add.mutate(productId)),
    isPending: add.isPending || remove.isPending,
  }
}