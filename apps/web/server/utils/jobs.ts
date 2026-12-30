export const INBOX_FILTERS = ['all', 'review', 'kept', 'dismissed'] as const
export type InboxFilter = (typeof INBOX_FILTERS)[number]

export const DEFAULT_INBOX_PAGE_SIZE = 20
export const MAX_INBOX_PAGE_SIZE = 50
export const MAX_SEARCH_LENGTH = 100

export const JOB_DECISIONS = ['keep', 'dismiss', 'review'] as const
export type JobDecision = (typeof JOB_DECISIONS)[number]

export const INBOX_JOB_STATUSES = ['analysée', 'pertinente', 'ignorée'] as const
export type InboxJobStatus = (typeof INBOX_JOB_STATUSES)[number]

const FILTER_STATUSES: Record<InboxFilter, readonly InboxJobStatus[]> = {
  all: INBOX_JOB_STATUSES,
  review: ['analysée'],
  kept: ['pertinente'],
  dismissed: ['ignorée'],
}

const DECISION_STATUS: Record<JobDecision, InboxJobStatus> = {
  keep: 'pertinente',
  dismiss: 'ignorée',
  review: 'analysée',
}

const ALLOWED_PATCH_KEYS = new Set(['decision', 'read'])

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function asPlainObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function embeddedMatchScore(value: unknown): number | null {
  const entries = Array.isArray(value) ? value : value ? [value] : []
  for (const entry of entries) {
    const score = asFiniteNumber(asRecord(entry).score)
    if (score !== null) return score
  }
  return null
}

function embeddedSource(value: unknown): { label: string; type: string } | null {
  const source = asRecord(value)
  const label = asString(source.label).trim()
  const type = asString(source.source_type).trim()
  if (!label && !type) return null
  return { label: label || type, type }
}

export function parseInboxFilter(raw: unknown): { filter: InboxFilter | null; error: string | null } {
  if (raw === undefined || raw === null || raw === '') {
    return { filter: 'all', error: null }
  }
  if (typeof raw === 'string' && (INBOX_FILTERS as readonly string[]).includes(raw)) {
    return { filter: raw as InboxFilter, error: null }
  }
  return { filter: null, error: 'Filtre inbox invalide.' }
}

export function filterToStatuses(filter: InboxFilter): readonly InboxJobStatus[] {
  return FILTER_STATUSES[filter]
}

export function isInboxStatus(value: unknown): value is InboxJobStatus {
  return (
    typeof value === 'string' && (INBOX_JOB_STATUSES as readonly string[]).includes(value)
  )
}

export function parsePageParam(raw: unknown): number {
  if (typeof raw === 'string' && /^[1-9]\d*$/.test(raw.trim())) {
    const page = Number(raw.trim())
    if (Number.isSafeInteger(page) && page > 0) return page
  }
  return 1
}

export function parseLimitParam(raw: unknown): number {
  if (typeof raw === 'string' && /^[1-9]\d*$/.test(raw.trim())) {
    const limit = Number(raw.trim())
    if (Number.isSafeInteger(limit) && limit > 0) {
      return Math.min(limit, MAX_INBOX_PAGE_SIZE)
    }
  }
  return DEFAULT_INBOX_PAGE_SIZE
}

export function normalizeSearchQuery(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SEARCH_LENGTH)
    .trim()
}

export function buildSearchFilter(raw: unknown): string | null {
  const query = normalizeSearchQuery(raw)
  if (!query) return null
  const escapedLike = query.replace(/[\\%_]/g, '\\$&')
  const like = `%${escapedLike}%`
  const quoted = like.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return `title.ilike."${quoted}",company.ilike."${quoted}",location.ilike."${quoted}"`
}

export function decisionToStatus(decision: JobDecision): InboxJobStatus {
  return DECISION_STATUS[decision]
}

export function parseJobPatch(body: unknown): {
  decision: JobDecision | undefined
  read: boolean | undefined
  error: string | null
} {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { decision: undefined, read: undefined, error: 'Données de modification invalides.' }
  }

  const record = body as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (!ALLOWED_PATCH_KEYS.has(key)) {
      return {
        decision: undefined,
        read: undefined,
        error: 'Champ de modification non reconnu.',
      }
    }
  }

  let decision: JobDecision | undefined
  if (Object.prototype.hasOwnProperty.call(record, 'decision')) {
    if (
      typeof record.decision !== 'string' ||
      !(JOB_DECISIONS as readonly string[]).includes(record.decision)
    ) {
      return { decision: undefined, read: undefined, error: 'Décision invalide.' }
    }
    decision = record.decision as JobDecision
  }

  let read: boolean | undefined
  if (Object.prototype.hasOwnProperty.call(record, 'read')) {
    if (typeof record.read !== 'boolean') {
      return { decision: undefined, read: undefined, error: 'Indicateur de lecture invalide.' }
    }
    read = record.read
  }

  if (decision === undefined && read === undefined) {
    return { decision: undefined, read: undefined, error: 'Aucune modification à enregistrer.' }
  }

  return { decision, read, error: null }
}

export type PublicJobSummary = {
  id: string
  title: string
  company: string | null
  location: string | null
  contractType: string | null
  salaryText: string | null
  publishedAt: string | null
  createdAt: string | null
  updatedAt: string | null
  status: string
  readAt: string | null
  score: number | null
  source: { label: string; type: string } | null
}

export function toPublicJobSummary(row: unknown): PublicJobSummary {
  const source = asRecord(row)
  return {
    id: asString(source.id),
    title: asString(source.title),
    company: asNullableString(source.company),
    location: asNullableString(source.location),
    contractType: asNullableString(source.contract_type),
    salaryText: asNullableString(source.salary_text),
    publishedAt: asNullableString(source.published_at),
    createdAt: asNullableString(source.created_at),
    updatedAt: asNullableString(source.updated_at),
    status: asString(source.status) || 'nouvelle',
    readAt: asNullableString(source.read_at),
    score: embeddedMatchScore(source.job_matches),
    source: embeddedSource(source.sources),
  }
}

export type PublicJobDetail = PublicJobSummary & {
  description: string | null
  canonicalUrl: string | null
}

export function toPublicJobDetail(row: unknown): PublicJobDetail {
  const source = asRecord(row)
  return {
    ...toPublicJobSummary(row),
    description: asNullableString(source.description),
    canonicalUrl: sanitizeExternalUrl(source.canonical_url),
  }
}

export type PublicJobAnalysis = {
  id: string
  modelId: string | null
  promptVersion: string | null
  extractedRequirements: unknown[]
  seniority: string | null
  riskFlags: unknown[]
  confidence: number | null
  summary: string | null
  analyzedAt: string | null
}

export function toPublicJobAnalysis(row: unknown): PublicJobAnalysis {
  const source = asRecord(row)
  return {
    id: asString(source.id),
    modelId: asNullableString(source.model_id),
    promptVersion: asNullableString(source.prompt_version),
    extractedRequirements: asArray(source.extracted_requirements),
    seniority: asNullableString(source.seniority),
    riskFlags: asArray(source.risk_flags),
    confidence: asFiniteNumber(source.confidence),
    summary: asNullableString(source.summary),
    analyzedAt: asNullableString(source.analyzed_at),
  }
}

export type PublicJobMatch = {
  score: number
  scoreBreakdown: Record<string, unknown>
  missingRequirements: unknown[]
  matchedSkills: unknown[]
  calculatedAt: string | null
}

export function toPublicJobMatch(row: unknown): PublicJobMatch {
  const source = asRecord(row)
  return {
    score: asFiniteNumber(source.score) ?? 0,
    scoreBreakdown: asPlainObject(source.score_breakdown),
    missingRequirements: asArray(source.missing_requirements),
    matchedSkills: asArray(source.matched_skills),
    calculatedAt: asNullableString(source.calculated_at),
  }
}

export function sanitizeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch {
    return null
  }
  return null
}
