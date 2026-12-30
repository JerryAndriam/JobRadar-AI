function badRequest(message: string) {
  return createError({
    statusCode: 400,
    message,
    data: { message },
  })
}

function notFound(message = 'Document introuvable.') {
  return createError({
    statusCode: 404,
    message,
    data: { message },
  })
}

export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!isUuid(id)) {
    throw badRequest('Identifiant de document invalide.')
  }

  const body = (await readBody(event)) as Record<string, unknown> | null
  if (!body || typeof body !== 'object') {
    throw badRequest('Données de modification invalides.')
  }

  let nextLabel: string | null = null
  if (Object.prototype.hasOwnProperty.call(body, 'label')) {
    const parsedLabel = parseDocumentLabel(body.label)
    if (parsedLabel.error || !parsedLabel.label) {
      throw badRequest(parsedLabel.error || 'Le libellé du document est obligatoire.')
    }
    nextLabel = parsedLabel.label
  }

  let setPrimary = false
  if (Object.prototype.hasOwnProperty.call(body, 'isPrimary') && body.isPrimary !== undefined) {
    if (body.isPrimary !== true) {
      throw badRequest('Seule la définition comme document principal est prise en charge.')
    }
    setPrimary = true
  }

  if (nextLabel === null && !setPrimary) {
    throw badRequest('Aucune modification à enregistrer.')
  }

  const { data: existing, error: existingError } = await supabase
    .from('candidate_documents')
    .select('id, user_id, status')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (existingError) {
    throwSupabaseError(existingError, 'Erreur document', 'Impossible de charger ce document.')
  }
  if (!existing || existing.status !== 'actif') {
    throw notFound()
  }

  if (nextLabel !== null) {
    const { error: updateError } = await supabase
      .from('candidate_documents')
      .update({ label: nextLabel })
      .eq('id', id)
      .eq('user_id', user.id)

    if (updateError) {
      throwSupabaseError(updateError, 'Erreur renommage document', 'Impossible de renommer ce document.')
    }
  }

  if (setPrimary) {
    const { error: primaryError } = await supabase.rpc('set_primary_document', {
      p_document_id: id,
    })

    if (primaryError) {
      if (primaryError.code === 'P0002') {
        throw notFound()
      }
      throwSupabaseError(
        primaryError,
        'Erreur définition CV principal',
        'Impossible de définir ce document comme principal.',
      )
    }
  }

  const { data: saved, error: reloadError } = await supabase
    .from('candidate_documents')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (reloadError || !saved) {
    throwSupabaseError(
      reloadError,
      'Erreur relecture document',
      'Impossible de recharger le document modifié.',
    )
  }

  return { document: toPublicDocument(saved) }
})
