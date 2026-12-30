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
    .select('id, type, storage_path, is_primary, status')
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

  if (document.is_primary && document.status === 'actif') {
    const { count: otherCount, error: countError } = await supabase
      .from('candidate_documents')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('type', document.type)
      .eq('status', 'actif')
      .neq('id', id)

    if (countError) {
      throwSupabaseError(countError, 'Erreur comptage documents', 'Impossible de vérifier vos documents.')
    }

    if ((otherCount || 0) > 0) {
      const isCv = document.type === 'cv_original' || document.type === 'cv_adapted'
      const message = isCv
        ? 'Désignez d’abord un autre CV principal avant de supprimer celui-ci.'
        : 'Désignez d’abord un autre document principal avant de supprimer celui-ci.'
      throw createError({
        statusCode: 409,
        message,
        data: { message },
      })
    }
  }

  const { error: storageError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .remove([String(document.storage_path)])

  if (storageError) {
    console.error(`[documents] Suppression storage impossible: ${storageError.message || 'erreur storage'}`)
    throw createError({
      statusCode: 503,
      message: 'Impossible de supprimer le fichier dans le stockage. Réessayez.',
      data: { message: 'Impossible de supprimer le fichier dans le stockage. Réessayez.' },
    })
  }

  const { error: deleteError } = await supabase
    .from('candidate_documents')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (deleteError) {
    throwSupabaseError(
      deleteError,
      'Erreur suppression document',
      'Impossible de supprimer ce document.',
    )
  }

  return { deleted: true, id }
})
