import { createHash } from 'node:crypto'

function badRequest(message: string) {
  return createError({
    statusCode: 400,
    message,
    data: { message },
  })
}

export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)
  const body = (await readBody(event)) as Record<string, unknown> | null

  if (!body || typeof body !== 'object') {
    throw badRequest('Données d’import invalides.')
  }

  const parsedLabel = parseDocumentLabel(body.label)
  if (parsedLabel.error || !parsedLabel.label) {
    throw badRequest(parsedLabel.error || 'Le libellé du document est obligatoire.')
  }

  if (!validateDocumentStoragePath(body.storagePath, user.id)) {
    throw badRequest('Chemin de stockage invalide.')
  }
  const storagePath = body.storagePath as string

  const fileName = normalizeDocumentFileName(body.fileName)
  const requestedPrimary = body.isPrimary === true
  const bucket = supabase.storage.from(DOCUMENTS_BUCKET)

  const cleanupObject = async () => {
    const { error } = await bucket.remove([storagePath])
    if (error) {
      console.error(`[documents] Nettoyage impossible pour ${storagePath}: ${error.message || 'erreur storage'}`)
    }
  }

  const { data: blob, error: downloadError } = await bucket.download(storagePath)
  if (downloadError || !blob) {
    console.error(`[documents] Téléchargement impossible: ${downloadError?.message || 'objet introuvable'}`)
    throw badRequest('Le fichier envoyé est introuvable dans le stockage. Réessayez l’import.')
  }

  if (blob.size <= 0) {
    await cleanupObject()
    throw badRequest('Le fichier envoyé est vide.')
  }

  if (blob.size > MAX_DOCUMENT_BYTES) {
    await cleanupObject()
    throw createError({
      statusCode: 413,
      message: 'Le fichier dépasse la taille maximale autorisée de 10 Mo.',
      data: { message: 'Le fichier dépasse la taille maximale autorisée de 10 Mo.' },
    })
  }

  const buffer = Buffer.from(await blob.arrayBuffer())
  if (!isPdfBytes(buffer.subarray(0, 8))) {
    await cleanupObject()
    throw badRequest('Le fichier doit être un PDF valide.')
  }

  const checksum = createHash('sha256').update(buffer).digest('hex')

  const { count: activeCvCount, error: countError } = await supabase
    .from('candidate_documents')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('type', 'cv_original')
    .eq('status', 'actif')

  if (countError) {
    await cleanupObject()
    throwSupabaseError(countError, 'Erreur comptage documents', 'Impossible de vérifier vos CV existants.')
  }

  const { data: inserted, error: insertError } = await supabase
    .from('candidate_documents')
    .insert({
      user_id: user.id,
      type: 'cv_original',
      source: 'upload',
      storage_path: storagePath,
      file_name: fileName,
      label: parsedLabel.label,
      mime_type: 'application/pdf',
      size_bytes: buffer.length,
      checksum_sha256: checksum,
      status: 'actif',
      is_primary: false,
    })
    .select('*')
    .single()

  if (insertError || !inserted) {
    if (isUniqueViolation(insertError)) {
      throw createError({
        statusCode: 409,
        message: 'Ce fichier est déjà enregistré dans vos documents.',
        data: { message: 'Ce fichier est déjà enregistré dans vos documents.' },
      })
    }
    await cleanupObject()
    throwSupabaseError(insertError, 'Erreur création document', 'Impossible d’enregistrer ce document.')
  }

  const insertedId = String((inserted as Record<string, unknown>).id)
  const shouldBecomePrimary = requestedPrimary || (activeCvCount || 0) === 0

  if (shouldBecomePrimary) {
    const { error: primaryError } = await supabase.rpc('set_primary_document', {
      p_document_id: insertedId,
    })

    if (primaryError) {
      const { error: rollbackError } = await supabase
        .from('candidate_documents')
        .delete()
        .eq('id', insertedId)
        .eq('user_id', user.id)
      if (!rollbackError) {
        await cleanupObject()
      }
      throwSupabaseError(
        primaryError,
        'Erreur définition CV principal',
        'Impossible de définir ce CV comme principal.',
      )
    }
  }

  const { data: saved, error: reloadError } = await supabase
    .from('candidate_documents')
    .select('*')
    .eq('id', insertedId)
    .eq('user_id', user.id)
    .single()

  if (reloadError || !saved) {
    throwSupabaseError(
      reloadError,
      'Erreur relecture document',
      'Le document est enregistré, mais impossible de le recharger.',
    )
  }

  setResponseStatus(event, 201)
  return { document: toPublicDocument(saved) }
})
