export type JobSource = {
  label: string
  type: string
}

export type JobSummary = {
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
  source: JobSource | null
}

export type JobDetail = JobSummary & {
  description: string | null
  canonicalUrl: string | null
}

export type JobAnalysis = {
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

export type JobMatch = {
  score: number
  scoreBreakdown: Record<string, unknown>
  missingRequirements: unknown[]
  matchedSkills: unknown[]
  calculatedAt: string | null
}

export type JobsResponse = {
  jobs: JobSummary[]
  total: number
  page: number
  limit: number
}

export type JobDetailResponse = {
  job: JobDetail
  analysis: JobAnalysis | null
  match: JobMatch | null
}

export type JobPatchResponse = {
  job: JobDetail
}

export function jobStatusLabel(status: string): string {
  switch (status) {
    case 'analysée':
      return 'À examiner'
    case 'pertinente':
      return 'Retenue'
    case 'ignorée':
      return 'Écartée'
    case 'nouvelle':
      return 'Nouvelle'
    case 'expirée':
      return 'Expirée'
    case 'archivée':
      return 'Archivée'
    default:
      return status
  }
}

export function jobStatusTone(status: string): 'review' | 'kept' | 'dismissed' | 'neutral' {
  switch (status) {
    case 'analysée':
      return 'review'
    case 'pertinente':
      return 'kept'
    case 'ignorée':
      return 'dismissed'
    default:
      return 'neutral'
  }
}

export function formatJobDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatJobScore(score: number | null): string {
  if (score === null || !Number.isFinite(score)) return '—'
  return String(Math.round(score))
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function formatListedItem(item: unknown): string {
  if (typeof item === 'string') return item
  if (typeof item === 'number' || typeof item === 'boolean') return String(item)
  const record = asRecord(item)
  if (record) {
    const candidate = record.skill ?? record.name ?? record.label ?? record.requirement ?? record.title
    if (typeof candidate === 'string' && candidate.trim()) {
      const detail = record.reason ?? record.detail ?? record.description
      if (typeof detail === 'string' && detail.trim()) return `${candidate} — ${detail}`
      return candidate
    }
    try {
      return JSON.stringify(item)
    } catch {
      return 'Élément'
    }
  }
  return String(item ?? '')
}

export function formatBreakdownValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) {
    if (value.length === 0) return '—'
    return value.map((entry) => formatListedItem(entry)).join(', ')
  }
  try {
    return JSON.stringify(value)
  } catch {
    return '—'
  }
}
