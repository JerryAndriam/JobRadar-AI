type ApiErrorPayload = {
  message?: unknown
  errors?: unknown
}

type ApiErrorShape = {
  data?: ApiErrorPayload & { data?: ApiErrorPayload }
  statusMessage?: unknown
  message?: unknown
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const err = (error ?? {}) as ApiErrorShape
  const nested = err.data?.data
  const candidates = [nested?.message, err.data?.message, err.statusMessage, err.message]

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
  }

  return fallback
}
