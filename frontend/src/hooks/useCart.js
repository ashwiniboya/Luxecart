import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/context/AuthContext"
import { addCartItem, getCart, removeCartItem, updateCartItem } from "@/services/cart"

export function useCart() {
  const { session } = useAuth()
  return useQuery({ queryKey: ["cart"], queryFn: getCart, enabled: !!session })
}

function useCartMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
  })
}

export const useAddToCart = () => useCartMutation(addCartItem)
export const useUpdateCartItem = () =>
  useCartMutation(({ itemId, quantity }) => updateCartItem(itemId, quantity))
export const useRemoveCartItem = () => useCartMutation(removeCartItem)