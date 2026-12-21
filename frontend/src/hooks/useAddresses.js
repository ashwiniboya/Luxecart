import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/context/AuthContext"
import {
  createAddress,
  deleteAddress,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from "@/services/addresses"

export function useAddresses() {
  const { session } = useAuth()
  return useQuery({ queryKey: ["addresses"], queryFn: getAddresses, enabled: !!session })
}

export function useAddressMutations() {
  const queryClient = useQueryClient()
  const onSuccess = (list) => queryClient.setQueryData(["addresses"], list)

  return {
    create: useMutation({ mutationFn: createAddress, onSuccess }),
    update: useMutation({ mutationFn: ({ id, body }) => updateAddress(id, body), onSuccess }),
    remove: useMutation({ mutationFn: deleteAddress, onSuccess }),
    makeDefault: useMutation({ mutationFn: setDefaultAddress, onSuccess }),
  }
}