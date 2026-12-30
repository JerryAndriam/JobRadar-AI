export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!isUuid(id)) {
    throw createError({
      statusCode: 400,
      message: 'Identifiant d’offre invalide.',
      data: { message: 'Identifiant d’offre invalide.' },
    })
  }

  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .select(
      'id,title,company,location,contract_type,salary_text,description,canonical_url,published_at,created_at,updated_at,status,read_at,sources(label,source_type),job_matches(score,user_id)',
    )
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (jobError) {
    throwSupabaseError(jobError, 'Erreur offre', 'Impossible de charger cette offre.')
  }
  if (!job) {
    throw createError({
      statusCode: 404,
      message: 'Offre introuvable.',
      data: { message: 'Offre introuvable.' },
    })
  }

  const [analysisResult, matchResult] = await Promise.all([
    supabase
      .from('job_analyses')
      .select(
        'id,model_id,prompt_version,extracted_requirements,seniority,risk_flags,confidence,summary,analyzed_at',
      )
      .eq('job_id', id)
      .order('analyzed_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('job_matches')
      .select('score,score_breakdown,missing_requirements,matched_skills,calculated_at')
      .eq('job_id', id)
      .eq('user_id', user.id)
      .maybeSingle(),
  ])

  if (analysisResult.error) {
    throwSupabaseError(analysisResult.error, 'Erreur analyse offre', 'Impossible de charger l’analyse.')
  }
  if (matchResult.error) {
    throwSupabaseError(matchResult.error, 'Erreur matching offre', 'Impossible de charger le matching.')
  }

  return {
    job: toPublicJobDetail(job),
    analysis: analysisResult.data ? toPublicJobAnalysis(analysisResult.data) : null,
    match: matchResult.data ? toPublicJobMatch(matchResult.data) : null,
  }
})
