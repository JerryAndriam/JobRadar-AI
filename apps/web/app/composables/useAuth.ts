import type { Session, User } from '@supabase/supabase-js'

export function useAuth() {
  const user = useState<User | null>('jr-user', () => null)
  const session = useState<Session | null>('jr-session', () => null)
  const ready = useState<boolean>('jr-auth-ready', () => false)
  const error = useState<string | null>('jr-auth-error', () => null)

  const configured = computed(() => isSupabaseConfigured())
  const isAuthenticated = computed(() => Boolean(user.value))

  async function refresh() {
    if (!configured.value) {
      ready.value = true
      user.value = null
      session.value = null
      return
    }

    const supabase = useSupabase()
    const { data, error: err } = await supabase.auth.getSession()
    if (err) {
      error.value = err.message
      user.value = null
      session.value = null
    } else {
      session.value = data.session
      user.value = data.session?.user ?? null
      error.value = null
    }
    ready.value = true
  }

  async function signInWithGoogle() {
    error.value = null

    if (!configured.value) {
      error.value = "Supabase n'est pas configuré. Renseigne NUXT_PUBLIC_SUPABASE_URL et NUXT_PUBLIC_SUPABASE_ANON_KEY dans .env."
      return
    }

    const supabase = useSupabase()
    const config = useRuntimeConfig()
    const siteUrl = String(config.public.siteUrl || window.location.origin).replace(/\/$/, '')

    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${siteUrl}/auth/confirm`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })

    if (err) error.value = err.message
  }

  async function signOut() {
    error.value = null

    if (!configured.value) {
      user.value = null
      session.value = null
      return
    }

    const supabase = useSupabase()
    const { error: err } = await supabase.auth.signOut()
    if (err) {
      error.value = err.message
      return
    }

    user.value = null
    session.value = null
    await navigateTo('/')
  }

  return { user, session, ready, error, configured, isAuthenticated, refresh, signInWithGoogle, signOut }
}
