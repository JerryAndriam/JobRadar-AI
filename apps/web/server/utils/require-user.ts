import type { H3Event } from 'h3'

export async function requireUser(event: H3Event) {
  const { supabase, configured } = createSupabaseServerClient(event)

  if (!configured) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Supabase non configuré',
      data: { message: "La configuration Supabase est manquante." },
    })
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Non authentifié',
      data: { message: 'Authentification requise.' },
    })
  }

  return { supabase, user }
}
