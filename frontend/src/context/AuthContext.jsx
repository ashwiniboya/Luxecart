import { createContext, useContext, useEffect, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/lib/supabaseClient"
import { getMe } from "@/services/users"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id
  const profileQuery = useQuery({
    queryKey: ["me", userId],
    queryFn: getMe,
    enabled: !!session,
  })

  const signOut = async () => {
    await supabase.auth.signOut()
    queryClient.clear()
  }

  const setProfile = (profile) => queryClient.setQueryData(["me", userId], profile)

  const value = {
    session,
    profile: profileQuery.data ?? null,
    isAdmin: profileQuery.data?.role === "admin",
    loading: sessionLoading || (!!session && profileQuery.isLoading),
    signOut,
    setProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}