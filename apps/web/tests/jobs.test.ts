import assert from 'node:assert/strict'
import test from 'node:test'
import {
  formatBreakdownValue,
  formatJobDate,
  formatJobScore,
  formatListedItem,
  jobStatusLabel,
  jobStatusTone,
} from '../app/utils/jobs.ts'
import {
  buildSearchFilter,
  decisionToStatus,
  filterToStatuses,
  INBOX_FILTERS,
  isInboxStatus,
  MAX_INBOX_PAGE_SIZE,
  MAX_SEARCH_LENGTH,
  normalizeSearchQuery,
  parseInboxFilter,
  parseJobPatch,
  parseLimitParam,
  parsePageParam,
  sanitizeExternalUrl,
  toPublicJobAnalysis,
  toPublicJobDetail,
  toPublicJobMatch,
  toPublicJobSummary,
} from '../server/utils/jobs.ts'

test('les libellés et tons de statut inbox sont cohérents', () => {
  assert.equal(jobStatusLabel('analysée'), 'À examiner')
  assert.equal(jobStatusLabel('pertinente'), 'Retenue')
  assert.equal(jobStatusLabel('ignorée'), 'Écartée')
  assert.equal(jobStatusLabel('archivée'), 'Archivée')
  assert.equal(jobStatusLabel('inconnu'), 'inconnu')

  assert.equal(jobStatusTone('analysée'), 'review')
  assert.equal(jobStatusTone('pertinente'), 'kept')
  assert.equal(jobStatusTone('ignorée'), 'dismissed')
  assert.equal(jobStatusTone('archivée'), 'neutral')
})

test('formatJobDate et formatJobScore gèrent les valeurs absentes', () => {
  assert.equal(formatJobDate(null), '—')
  assert.equal(formatJobDate('invalide'), '—')
  assert.notEqual(formatJobDate('2026-01-12T00:00:00.000Z'), '—')
  assert.equal(formatJobScore(null), '—')
  assert.equal(formatJobScore(82.5), '83')
  assert.equal(formatJobScore(0), '0')
})

test('formatListedItem et formatBreakdownValue affichent des valeurs inconnues sans casser', () => {
  assert.equal(formatListedItem('TypeScript'), 'TypeScript')
  assert.equal(formatListedItem({ skill: 'Docker', reason: 'non cité' }), 'Docker — non cité')
  assert.equal(formatListedItem(42), '42')
  assert.equal(formatBreakdownValue(null), '—')
  assert.equal(formatBreakdownValue(['a', { name: 'b' }]), 'a, b')
  assert.equal(formatBreakdownValue(12), '12')
})

test('les filtres inbox couvrent les quatre vues attendues', () => {
  assert.deepEqual([...INBOX_FILTERS], ['all', 'review', 'kept', 'dismissed'])
})

test('parseInboxFilter accepte les filtres connus et refuse les autres', () => {
  assert.deepEqual(parseInboxFilter('kept'), { filter: 'kept', error: null })
  assert.deepEqual(parseInboxFilter('review'), { filter: 'review', error: null })
  assert.deepEqual(parseInboxFilter('dismissed'), { filter: 'dismissed', error: null })
  assert.deepEqual(parseInboxFilter(undefined), { filter: 'all', error: null })
  assert.deepEqual(parseInboxFilter(''), { filter: 'all', error: null })
  assert.equal(parseInboxFilter('inconnu').filter, null)
  assert.match(String(parseInboxFilter('inconnu').error), /filtre/i)
})

test('filterToStatuses mappe les vues vers les statuts métier', () => {
  assert.deepEqual(filterToStatuses('all'), ['analysée', 'pertinente', 'ignorée'])
  assert.deepEqual(filterToStatuses('review'), ['analysée'])
  assert.deepEqual(filterToStatuses('kept'), ['pertinente'])
  assert.deepEqual(filterToStatuses('dismissed'), ['ignorée'])
})

test('isInboxStatus n’accepte que les statuts visibles dans l’inbox', () => {
  assert.equal(isInboxStatus('analysée'), true)
  assert.equal(isInboxStatus('pertinente'), true)
  assert.equal(isInboxStatus('ignorée'), true)
  assert.equal(isInboxStatus('nouvelle'), false)
  assert.equal(isInboxStatus('expirée'), false)
  assert.equal(isInboxStatus('archivée'), false)
  assert.equal(isInboxStatus(null), false)
})

test('parsePageParam et parseLimitParam bornent les valeurs', () => {
  assert.equal(parsePageParam(undefined), 1)
  assert.equal(parsePageParam('3'), 3)
  assert.equal(parsePageParam('0'), 1)
  assert.equal(parsePageParam('-2'), 1)
  assert.equal(parsePageParam('2.5'), 1)
  assert.equal(parsePageParam('abc'), 1)

  assert.equal(MAX_INBOX_PAGE_SIZE, 50)
  assert.equal(parseLimitParam(undefined), 20)
  assert.equal(parseLimitParam('10'), 10)
  assert.equal(parseLimitParam('0'), 20)
  assert.equal(parseLimitParam('500'), MAX_INBOX_PAGE_SIZE)
  assert.equal(parseLimitParam('abc'), 20)
})

test('normalizeSearchQuery nettoie, borne et neutralise les caractères de contrôle', () => {
  assert.equal(MAX_SEARCH_LENGTH, 100)
  assert.equal(normalizeSearchQuery('  dev   "TS"  '), 'dev "TS"')
  assert.equal(normalizeSearchQuery('a\u0000b\nc'), 'ab c')
  assert.equal(normalizeSearchQuery('x'.repeat(200)).length, MAX_SEARCH_LENGTH)
  assert.equal(normalizeSearchQuery(null), '')
  assert.equal(normalizeSearchQuery({}), '')
})

test('buildSearchFilter construit une recherche échappée ou renvoie null', () => {
  assert.equal(buildSearchFilter('   '), null)
  assert.equal(
    buildSearchFilter('Dev'),
    'title.ilike."%Dev%",company.ilike."%Dev%",location.ilike."%Dev%"',
  )

  const tricky = buildSearchFilter('a,"b"%_')
  assert.ok(tricky)
  assert.ok(tricky.includes('\\"'))
  assert.ok(tricky.includes('\\\\%'))
  assert.ok(tricky.includes('\\\\_'))
  assert.equal(tricky, buildSearchFilter('a,"b"%_'))
})

test('decisionToStatus et parseJobPatch valident les modifications', () => {
  assert.equal(decisionToStatus('keep'), 'pertinente')
  assert.equal(decisionToStatus('dismiss'), 'ignorée')
  assert.equal(decisionToStatus('review'), 'analysée')

  assert.deepEqual(parseJobPatch({ decision: 'keep' }), {
    decision: 'keep',
    read: undefined,
    error: null,
  })
  assert.deepEqual(parseJobPatch({ read: true }), {
    decision: undefined,
    read: true,
    error: null,
  })
  assert.deepEqual(parseJobPatch({ decision: 'dismiss', read: false }), {
    decision: 'dismiss',
    read: false,
    error: null,
  })

  assert.match(String(parseJobPatch({}).error), /modification/i)
  assert.match(String(parseJobPatch(null).error), /modification/i)
  assert.match(String(parseJobPatch({ decision: 'delete' }).error), /décision/i)
  assert.match(String(parseJobPatch({ read: 'oui' }).error), /lecture/i)
  assert.match(String(parseJobPatch({ status: 'pertinente' }).error), /champ/i)
  assert.match(String(parseJobPatch({ decision: 'keep', extra: 1 }).error), /champ/i)
})

test('toPublicJobSummary expose seulement les métadonnées publiques', () => {
  const row = {
    id: '99999999-8888-4777-8666-555555555555',
    title: 'Développeur TypeScript',
    company: 'Acme',
    location: 'Antananarivo',
    contract_type: 'CDI',
    salary_text: 'À négocier',
    published_at: '2026-01-01T00:00:00.000Z',
    created_at: '2026-01-02T00:00:00.000Z',
    updated_at: '2026-01-03T00:00:00.000Z',
    status: 'pertinente',
    read_at: null,
    storage_path: 'interne',
    sources: { label: 'LinkedIn', source_type: 'linkedin' },
    job_matches: [{ score: '82.5', user_id: 'u' }],
  }

  const summary = toPublicJobSummary(row)
  assert.equal(summary.id, row.id)
  assert.equal(summary.title, 'Développeur TypeScript')
  assert.equal(summary.company, 'Acme')
  assert.equal(summary.location, 'Antananarivo')
  assert.equal(summary.contractType, 'CDI')
  assert.equal(summary.salaryText, 'À négocier')
  assert.equal(summary.status, 'pertinente')
  assert.equal(summary.readAt, null)
  assert.equal(summary.score, 82.5)
  assert.deepEqual(summary.source, { label: 'LinkedIn', type: 'linkedin' })
  assert.equal('storage_path' in summary, false)
  assert.equal('job_matches' in summary, false)
  assert.equal('sources' in summary, false)

  const empty = toPublicJobSummary({ id: 'x', title: 'Sans score' })
  assert.equal(empty.score, null)
  assert.equal(empty.source, null)
  assert.equal(empty.company, null)
  assert.equal(empty.readAt, null)
})

test('toPublicJobDetail ajoute la description et une URL externe sûre', () => {
  const detail = toPublicJobDetail({
    id: '99999999-8888-4777-8666-555555555555',
    title: 'Développeur TypeScript',
    description: 'Ligne 1\n<script>alert(1)</script>',
    canonical_url: 'https://example.com/offre',
    raw_item_id: 'interne',
    sources: { label: 'Site carrière', source_type: 'jobboard' },
    job_matches: [{ score: 70 }],
  })

  assert.equal(detail.description, 'Ligne 1\n<script>alert(1)</script>')
  assert.equal(detail.canonicalUrl, 'https://example.com/offre')
  assert.equal(detail.score, 70)
  assert.deepEqual(detail.source, { label: 'Site carrière', type: 'jobboard' })
  assert.equal('raw_item_id' in detail, false)

  const unsafe = toPublicJobDetail({ id: 'x', title: 'T', canonical_url: 'javascript:alert(1)' })
  assert.equal(unsafe.canonicalUrl, null)
  assert.equal(unsafe.description, null)
})

test('toPublicJobAnalysis tolère les JSON partiels', () => {
  const analysis = toPublicJobAnalysis({
    id: 'a1',
    model_id: 'model-x',
    prompt_version: 'v1',
    extracted_requirements: [{ skill: 'TypeScript' }],
    seniority: 'intermédiaire',
    risk_flags: ['Salaire absent'],
    confidence: 0.87,
    summary: 'Bonne correspondance',
    analyzed_at: '2026-01-02T00:00:00.000Z',
  })
  assert.equal(analysis.id, 'a1')
  assert.equal(analysis.modelId, 'model-x')
  assert.equal(analysis.promptVersion, 'v1')
  assert.deepEqual(analysis.extractedRequirements, [{ skill: 'TypeScript' }])
  assert.deepEqual(analysis.riskFlags, ['Salaire absent'])
  assert.equal(analysis.confidence, 0.87)

  const partial = toPublicJobAnalysis({
    id: 'a2',
    extracted_requirements: { pas: 'un tableau' },
    risk_flags: null,
    confidence: '0.5',
  })
  assert.deepEqual(partial.extractedRequirements, [])
  assert.deepEqual(partial.riskFlags, [])
  assert.equal(partial.confidence, 0.5)
  assert.equal(partial.summary, null)
})

test('toPublicJobMatch expose score et détails avec valeurs par défaut', () => {
  const match = toPublicJobMatch({
    score: '82.5',
    score_breakdown: { skills: 30 },
    missing_requirements: ['Kubernetes'],
    matched_skills: ['TypeScript'],
    calculated_at: '2026-01-02T00:00:00.000Z',
  })
  assert.equal(match.score, 82.5)
  assert.deepEqual(match.scoreBreakdown, { skills: 30 })
  assert.deepEqual(match.missingRequirements, ['Kubernetes'])
  assert.deepEqual(match.matchedSkills, ['TypeScript'])

  const partial = toPublicJobMatch({ score: 'invalide', score_breakdown: [], matched_skills: null })
  assert.equal(partial.score, 0)
  assert.deepEqual(partial.scoreBreakdown, {})
  assert.deepEqual(partial.missingRequirements, [])
  assert.deepEqual(partial.matchedSkills, [])
})

test('sanitizeExternalUrl n’autorise que http et https', () => {
  assert.equal(sanitizeExternalUrl('https://example.com/offre?a=1'), 'https://example.com/offre?a=1')
  assert.equal(sanitizeExternalUrl('  http://example.com/x  '), 'http://example.com/x')
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null)
  assert.equal(sanitizeExternalUrl('data:text/html,<h1>x</h1>'), null)
  assert.equal(sanitizeExternalUrl('ftp://example.com/fichier'), null)
  assert.equal(sanitizeExternalUrl('/relative'), null)
  assert.equal(sanitizeExternalUrl(''), null)
  assert.equal(sanitizeExternalUrl(null), null)
})
