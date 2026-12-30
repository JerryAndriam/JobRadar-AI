export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!isUuid(id)) {
    throw createError({
      statusCode: 400,
      message: 'Identifiant de document invalide.',
      data: { message: 'Identifiant de document invalide.' },
    })
  }

  const { data: document, error: documentError } = await supabase
    .from('candidate_documents')
    .select('id, storage_path, file_name')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (documentError) {
    throwSupabaseError(documentError, 'Erreur document', 'Impossible de charger ce document.')
  }
  if (!document) {
    throw createError({
      statusCode: 404,
      message: 'Document introuvable.',
      data: { message: 'Document introuvable.' },
    })
  }

  const query = getQuery(event)
  const download = query.download === '1' || query.download === 'true'
  const options = download ? { download: String(document.file_name || 'document.pdf') } : undefined

  const { data: signed, error: signError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(String(document.storage_path), 60, options)

  if (signError || !signed?.signedUrl) {
    console.error(`[documents] URL signée impossible: ${signError?.message || 'erreur inconnue'}`)
    throw createError({
      statusCode: 503,
      message: 'Impossible de préparer l’accès au document. Réessayez.',
      data: { message: 'Impossible de préparer l’accès au document. Réessayez.' },
    })
  }

  return {
    url: signed.signedUrl,
    expiresIn: 60,
  }
})
