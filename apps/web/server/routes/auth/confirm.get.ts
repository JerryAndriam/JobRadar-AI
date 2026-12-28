export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const code = typeof query.code === 'string' ? query.code : ''
  const nextParam = typeof query.next === 'string' ? query.next : '/app'
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/app'

  const oauthError = typeof query.error_description === 'string'
    ? query.error_description
    : typeof query.error === 'string'
      ? query.error
      : ''

  if (oauthError) {
    return sendRedirect(event, `/?auth_error=${encodeURIComponent(oauthError)}`)
  }

  if (!code) {
    return sendRedirect(event, `/?auth_error=${encodeURIComponent('Code de connexion manquant.')}`)
  }

  const { supabase, configured } = createSupabaseServerClient(event)
  if (!configured) {
    return sendRedirect(event, `/?auth_error=${encodeURIComponent("Supabase n'est pas configuré.")}`)
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    return sendRedirect(event, `/?auth_error=${encodeURIComponent(error.message)}`)
  }

  return sendRedirect(event, next)
})
