export function getSupabaseConfig() {
  const config = useRuntimeConfig()
  const url = String(config.public.supabaseUrl || '').trim()
  const key = String(config.public.supabaseAnonKey || '').trim()
  const configured = Boolean(url && key && !url.includes('your-project-ref') && !key.includes('your-anon-key'))

  return {
    url: configured ? url : 'https://placeholder.supabase.co',
    key: configured ? key : 'placeholder-anon-key',
    configured,
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured
}
