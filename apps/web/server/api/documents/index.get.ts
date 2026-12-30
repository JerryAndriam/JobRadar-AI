export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)

  const { data, error } = await supabase
    .from('candidate_documents')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'actif')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throwSupabaseError(error, 'Erreur documents', 'Impossible de charger vos documents.')
  }

  return {
    documents: (data || []).map((row) => toPublicDocument(row)),
  }
})
