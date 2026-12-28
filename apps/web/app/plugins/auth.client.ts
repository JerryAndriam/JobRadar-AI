export default defineNuxtPlugin(async () => {
  const { refresh, user, session } = useAuth()
  await refresh()

  if (!isSupabaseConfigured()) return

  const supabase = useSupabase()
  supabase.auth.onAuthStateChange((_event, newSession) => {
    session.value = newSession
    user.value = newSession?.user ?? null
  })
})
