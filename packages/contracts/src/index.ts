import { z } from 'zod'

/** Types de tâches IA exposés par la Gateway (spécifications §9.1). */
export const TASK_TYPES = [
  'analyze_job',
  'match_profile',
  'build_application',
  'quality_check',
] as const

export const taskTypeSchema = z.enum(TASK_TYPES)

export const TASK_STATUSES = [
  'queued',
  'running',
  'completed',
  'failed',
] as const

export const taskStatusSchema = z.enum(TASK_STATUSES)

/** Statuts d'offre suggérés par le cahier des charges. */
export const JOB_STATUSES = [
  'nouvelle',
  'analysée',
  'pertinente',
  'ignorée',
  'expirée',
  'archivée',
] as const

export const jobStatusSchema = z.enum(JOB_STATUSES)

/** Statuts de candidature (spécifications §12.1). */
export const APPLICATION_STATUSES = [
  'draft',
  'needs_review',
  'approved',
  'sending',
  'sent',
  'send_failed',
  'response_received',
  'interview',
  'rejected',
  'closed',
] as const

export const applicationStatusSchema = z.enum(APPLICATION_STATUSES)

/** Statuts de collecte suggérés par le cahier des charges. */
export const COLLECTION_STATUSES = [
  'planifiée',
  'en_cours',
  'réussie',
  'partielle',
  'échouée',
  'désactivée',
] as const

export const collectionStatusSchema = z.enum(COLLECTION_STATUSES)

export const DOCUMENT_STATUSES = [
  'actif',
  'remplacé',
  'archivé',
  'suppression_en_attente',
] as const

export const documentStatusSchema = z.enum(DOCUMENT_STATUSES)

/** Codes d'erreur normalisés du contrat Gateway (spécifications §15.3). */
export const ERROR_CODES = [
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'INVALID_PAYLOAD',
  'MODEL_UNAVAILABLE',
  'MODEL_OUTPUT_INVALID',
  'TASK_TIMEOUT',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
  'NOT_FOUND',
  'NOT_IMPLEMENTED',
] as const

export const errorCodeSchema = z.enum(ERROR_CODES)

/**
 * Enveloppe de tâche n8n -> Gateway (spécifications §15.1).
 * Les champs inconnus sont refusés pour éviter toute fuite de secret dans le payload.
 */
export const taskRequestSchema = z
  .object({
    task_id: z.uuid(),
    task_type: taskTypeSchema,
    user_id: z.uuid(),
    correlation_id: z.uuid(),
    requested_model: z.string().min(1).max(120).optional(),
    payload: z.record(z.string(), z.unknown()),
  })
  .strict()

export type TaskRequest = z.infer<typeof taskRequestSchema>

/** Payload minimal de la tâche analyze_job : annonce uniquement, aucun CV complet. */
export const analyzeJobPayloadSchema = z
  .object({
    job_id: z.uuid(),
    job_text: z.string().min(20).max(100_000),
  })
  .strict()

export type AnalyzeJobPayload = z.infer<typeof analyzeJobPayloadSchema>

/**
 * Réponse normalisée de la Gateway (spécifications §15.2).
 * Sert de contrat indicatif : l'exécution réelle des agents arrivera aux lots suivants.
 */
export const taskResponseSchema = z
  .object({
    task_id: z.uuid(),
    status: taskStatusSchema,
    model_used: z.string().nullable().optional(),
    duration_ms: z.number().int().nonnegative().optional(),
    result: z.unknown().optional(),
    warnings: z.array(z.string()).optional(),
    trace_id: z.uuid().optional(),
  })
  .strict()

export type TaskResponse = z.infer<typeof taskResponseSchema>

/** Enveloppe d'erreur normalisée renvoyée par la Gateway. */
export const apiErrorSchema = z
  .object({
    error: z
      .object({
        code: errorCodeSchema,
        message: z.string().min(1),
        trace_id: z.uuid().optional(),
        details: z.array(z.unknown()).optional(),
      })
      .strict(),
  })
  .strict()

export type ApiError = z.infer<typeof apiErrorSchema>
