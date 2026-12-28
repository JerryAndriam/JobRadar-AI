export default defineNuxtRouteMiddleware(async (to) => {
  const { ready, refresh, isAuthenticated, user, error } = useAuth()
  if (!ready.value) await refresh()

  const config = useRuntimeConfig()
  const allowedEmail = String(config.public.allowedEmail || '').trim().toLowerCase()

  if (isAuthenticated.value && allowedEmail) {
    const email = String(user.value?.email || '').toLowerCase()
    if (email !== allowedEmail) {
      const supabase = useSupabase()
      await supabase.auth.signOut()
      user.value = null
      error.value = `Accès réservé à ${allowedEmail}.`
      if (to.path !== '/') return navigateTo('/')
      return
    }
  }

  const isPublic = to.path === '/' || to.path.startsWith('/auth/')

  if (isAuthenticated.value && to.path === '/') {
    return navigateTo('/app')
  }

  if (!isAuthenticated.value && !isPublic) {
    return navigateTo('/')
  }
})
