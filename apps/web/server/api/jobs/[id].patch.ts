function badRequest(message: string) {
  return createError({
    statusCode: 400,
    message,
    data: { message },
  })
}

export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!isUuid(id)) {
    throw badRequest('Identifiant d’offre invalide.')
  }

  const body = (await readBody(event)) as unknown
  const parsed = parseJobPatch(body)
  if (parsed.error) {
    throw badRequest(parsed.error)
  }

  const { data: existing, error: existingError } = await supabase
    .from('jobs')
    .select('id, status')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (existingError) {
    throwSupabaseError(existingError, 'Erreur offre', 'Impossible de charger cette offre.')
  }
  if (!existing) {
    throw createError({
      statusCode: 404,
      message: 'Offre introuvable.',
      data: { message: 'Offre introuvable.' },
    })
  }
  if (!isInboxStatus(existing.status)) {
    throw createError({
      statusCode: 409,
      message: 'Cette offre n’est plus dans l’inbox.',
      data: { message: 'Cette offre n’est plus dans l’inbox.' },
    })
  }

  const update: Record<string, unknown> = {}
  if (parsed.decision) {
    update.status = decisionToStatus(parsed.decision)
  }
  if (parsed.read !== undefined) {
    update.read_at = parsed.read ? new Date().toISOString() : null
  }

  const { data: saved, error: updateError } = await supabase
    .from('jobs')
    .update(update)
    .eq('id', id)
    .eq('user_id', user.id)
    .select(
      'id,title,company,location,contract_type,salary_text,description,canonical_url,published_at,created_at,updated_at,status,read_at,sources(label,source_type),job_matches(score,user_id)',
    )
    .single()

  if (updateError || !saved) {
    throwSupabaseError(updateError, 'Erreur modification offre', 'Impossible de modifier cette offre.')
  }

  return { job: toPublicJobDetail(saved) }
})
