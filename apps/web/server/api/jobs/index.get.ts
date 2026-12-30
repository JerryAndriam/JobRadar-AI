function badRequest(message: string) {
  return createError({
    statusCode: 400,
    message,
    data: { message },
  })
}

function timeValue(value: string | null): number {
  if (!value) return Number.NEGATIVE_INFINITY
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? Number.NEGATIVE_INFINITY : parsed
}

export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)
  const query = getQuery(event)

  const parsedFilter = parseInboxFilter(query.filter)
  if (parsedFilter.error || !parsedFilter.filter) {
    throw badRequest(parsedFilter.error || 'Filtre inbox invalide.')
  }

  const page = parsePageParam(query.page)
  const limit = parseLimitParam(query.limit)
  const searchFilter = buildSearchFilter(query.q)
  const statuses = filterToStatuses(parsedFilter.filter)

  let request = supabase
    .from('jobs')
    .select(
      'id,title,company,location,contract_type,salary_text,published_at,created_at,updated_at,status,read_at,sources(label,source_type),job_matches(score)',
    )
    .eq('user_id', user.id)
    .in('status', statuses)

  if (searchFilter) {
    request = request.or(searchFilter)
  }

  const { data, error } = await request

  if (error) {
    throwSupabaseError(error, 'Erreur liste offres', 'Impossible de charger vos offres.')
  }

  const sorted = (data || [])
    .map((row) => toPublicJobSummary(row))
    .sort((left, right) => {
      const leftScore = left.score
      const rightScore = right.score
      if (leftScore === null && rightScore !== null) return 1
      if (leftScore !== null && rightScore === null) return -1
      if (leftScore !== null && rightScore !== null && leftScore !== rightScore) {
        return rightScore - leftScore
      }
      return timeValue(right.createdAt) - timeValue(left.createdAt)
    })

  const from = (page - 1) * limit
  const jobs = sorted.slice(from, from + limit)

  return {
    jobs,
    total: sorted.length,
    page,
    limit,
  }
})
