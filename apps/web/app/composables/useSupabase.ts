import {
  createBrowserClient,
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

let browserClient: SupabaseClient | undefined

function getServerSupabaseClient(): SupabaseClient {
  const event = useRequestEvent()
  if (!event) {
    throw new Error('Contexte de requête serveur introuvable.')
  }

  const cached = (event.context as Record<string, unknown>)._jobradarSupabase as
    | SupabaseClient
    | undefined
  if (cached) return cached

  const { url, key } = getSupabaseConfig()

  const client = createServerClient(url, key, {
    cookies: {
      getAll() {
        return parseCookieHeader(String(event.node.req.headers.cookie || ''))
      },
      setAll(cookiesToSet, headers) {
        for (const [name, value] of Object.entries(headers)) {
          event.node.res.setHeader(name, value)
        }

        const existing = event.node.res.getHeader('set-cookie')
        const current = Array.isArray(existing)
          ? existing.map(String)
          : existing
            ? [String(existing)]
            : []

        const serialized = cookiesToSet.map(({ name, value, options }) =>
          serializeCookieHeader(name, value, options as Parameters<typeof serializeCookieHeader>[2]),
        )
        event.node.res.setHeader('set-cookie', [...current, ...serialized])
      },
    },
  }) as unknown as SupabaseClient

  ;(event.context as Record<string, unknown>)._jobradarSupabase = client
  return client
}

export function useSupabase(): SupabaseClient {
  if (import.meta.server) {
    return getServerSupabaseClient()
  }

  if (browserClient) return browserClient

  const { url, key } = getSupabaseConfig()
  browserClient = createBrowserClient(url, key) as unknown as SupabaseClient
  return browserClient
}
