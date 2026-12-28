import { createServerClient, parseCookieHeader } from '@supabase/ssr'
import type { H3Event } from 'h3'

export function createSupabaseServerClient(event: H3Event) {
  const config = useRuntimeConfig(event)
  const url = String(config.public.supabaseUrl || '').trim()
  const key = String(config.public.supabaseAnonKey || '').trim()
  const configured = Boolean(url && key && !url.includes('your-project-ref') && !key.includes('your-anon-key'))
  const safeUrl = configured ? url : 'https://placeholder.supabase.co'
  const safeKey = configured ? key : 'placeholder-anon-key'

  const supabase = createServerClient(safeUrl, safeKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(getRequestHeader(event, 'cookie') ?? '').map(({ name, value }) => ({
          name,
          value: value ?? '',
        }))
      },
      setAll(cookiesToSet, headers) {
        for (const [name, value] of Object.entries(headers)) {
          setResponseHeader(event, name, value)
        }
        for (const { name, value, options } of cookiesToSet) {
          setCookie(event, name, value, options as any)
        }
      },
    },
  })

  return { supabase, configured }
}
