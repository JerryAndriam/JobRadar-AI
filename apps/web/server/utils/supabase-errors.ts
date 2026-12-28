import { createError } from 'h3'

type SupabaseLikeError = {
  code?: string | null
  message?: string | null
} | null | undefined

function isPermissionError(error: SupabaseLikeError): boolean {
  if (!error) return false
  return error.code === '42501' || /permission denied/i.test(error.message || '')
}

export function throwSupabaseError(
  error: SupabaseLikeError,
  statusMessage: string,
  fallbackMessage: string,
): never {
  const technicalMessage = (error?.message || '').trim()

  if (isPermissionError(error)) {
    console.error(`[supabase] ${statusMessage}: ${technicalMessage || 'permission denied'}`)
    const message =
      'Accès à la base de données refusé. Appliquez les migrations Supabase (droits manquants) puis réessayez.'
    throw createError({
      statusCode: 503,
      message,
      data: { message },
    })
  }

  console.error(`[supabase] ${statusMessage}: ${technicalMessage || fallbackMessage}`)
  throw createError({
    statusCode: 500,
    message: fallbackMessage,
    data: { message: fallbackMessage },
  })
}
