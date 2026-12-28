export const EXPERIENCE_RANGE_OPTIONS = [
  { value: '0-1', label: '0 à 1 an' },
  { value: '1-3', label: '1 à 3 ans' },
  { value: '3-5', label: '3 à 5 ans' },
  { value: '5-10', label: '5 à 10 ans' },
  { value: '10+', label: '10 ans et plus' },
] as const

export type ExperienceRange = (typeof EXPERIENCE_RANGE_OPTIONS)[number]['value'] | ''

const RANGE_VALUES: Record<string, number> = {
  '0-1': 0.5,
  '1-3': 2,
  '3-5': 4,
  '5-10': 7.5,
  '10+': 10,
}

export function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string') return null

  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

export function yearsToRange(value: number | null | undefined): ExperienceRange {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) return ''
  if (value < 1) return '0-1'
  if (value < 3) return '1-3'
  if (value < 5) return '3-5'
  if (value < 10) return '5-10'
  return '10+'
}

export function rangeToYears(value: string): number | null {
  return RANGE_VALUES[value] ?? null
}
