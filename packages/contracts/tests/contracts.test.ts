import { describe, expect, it } from 'vitest'
import {
  APPLICATION_STATUSES,
  ERROR_CODES,
  JOB_STATUSES,
  TASK_TYPES,
  analyzeJobPayloadSchema,
  apiErrorSchema,
  errorCodeSchema,
  taskRequestSchema,
  taskResponseSchema,
} from '../src/index'

const taskId = '7c9b8b7e-4d0f-4a7e-9d2a-6f0b8c1d2e3f'
const userId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d'
const correlationId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const jobId = '99999999-8888-4777-8666-555555555555'

const validTask = {
  task_id: taskId,
  task_type: 'analyze_job',
  user_id: userId,
  correlation_id: correlationId,
  payload: {
    job_id: jobId,
    job_text: 'Développeur TypeScript intermédiaire, CDI à Antananarivo.',
  },
}

describe('taskRequestSchema', () => {
  it('accepte une enveloppe de tâche analyze_job valide', () => {
    const parsed = taskRequestSchema.parse(validTask)
    expect(parsed.task_id).toBe(taskId)
    expect(parsed.task_type).toBe('analyze_job')
  })

  it('accepte un modèle demandé facultatif', () => {
    const parsed = taskRequestSchema.parse({
      ...validTask,
      requested_model: 'opencode/iceman-free',
    })
    expect(parsed.requested_model).toBe('opencode/iceman-free')
  })

  it('refuse un identifiant qui n’est pas un UUID', () => {
    const result = taskRequestSchema.safeParse({ ...validTask, task_id: 'abc' })
    expect(result.success).toBe(false)
  })

  it('refuse un type de tâche inconnu', () => {
    const result = taskRequestSchema.safeParse({
      ...validTask,
      task_type: 'send_application',
    })
    expect(result.success).toBe(false)
  })

  it('refuse un champ supplémentaire non prévu', () => {
    const result = taskRequestSchema.safeParse({
      ...validTask,
      secrets: { token: 'ne-doit-pas-passer' },
    })
    expect(result.success).toBe(false)
  })

  it('refuse une enveloppe sans correlation_id', () => {
    const { correlation_id: _omitted, ...withoutCorrelation } = validTask
    const result = taskRequestSchema.safeParse(withoutCorrelation)
    expect(result.success).toBe(false)
  })
})

describe('analyzeJobPayloadSchema', () => {
  it('accepte un contenu d’annonce minimal', () => {
    const result = analyzeJobPayloadSchema.safeParse(validTask.payload)
    expect(result.success).toBe(true)
  })

  it('refuse un texte d’annonce vide ou trop court', () => {
    expect(
      analyzeJobPayloadSchema.safeParse({ job_id: jobId, job_text: 'court' })
        .success,
    ).toBe(false)
  })

  it('refuse un contenu sans job_id valide', () => {
    expect(
      analyzeJobPayloadSchema.safeParse({
        job_id: 'not-a-uuid',
        job_text: 'Développeur TypeScript intermédiaire, CDI à Antananarivo.',
      }).success,
    ).toBe(false)
  })

  it('refuse des champs non prévus dans le payload', () => {
    expect(
      analyzeJobPayloadSchema.safeParse({
        ...validTask.payload,
        full_cv: 'contenu sensible',
      }).success,
    ).toBe(false)
  })
})

describe('contrats métier', () => {
  it('expose les quatre types de tâches IA du cadrage', () => {
    expect(TASK_TYPES).toEqual([
      'analyze_job',
      'match_profile',
      'build_application',
      'quality_check',
    ])
  })

  it('expose les statuts de candidature des spécifications', () => {
    expect(APPLICATION_STATUSES).toEqual([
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
    ])
  })

  it('expose les statuts d’offre du cahier des charges', () => {
    expect(JOB_STATUSES).toEqual([
      'nouvelle',
      'analysée',
      'pertinente',
      'ignorée',
      'expirée',
      'archivée',
    ])
  })

  it('expose les codes d’erreur du contrat Gateway', () => {
    for (const code of [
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
    ]) {
      expect(ERROR_CODES).toContain(code)
      expect(errorCodeSchema.safeParse(code).success).toBe(true)
    }
    expect(errorCodeSchema.safeParse('SOMETHING_ELSE').success).toBe(false)
  })
})

describe('réponses API', () => {
  it('valide une réponse de tâche complétée', () => {
    const result = taskResponseSchema.safeParse({
      task_id: taskId,
      status: 'completed',
      model_used: 'opencode/iceman-free',
      duration_ms: 4820,
      result: { title: 'Développeur TypeScript' },
      warnings: [],
      trace_id: correlationId,
    })
    expect(result.success).toBe(true)
  })

  it('valide une enveloppe d’erreur normalisée', () => {
    const result = apiErrorSchema.safeParse({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Secret de service absent ou invalide.',
        trace_id: correlationId,
      },
    })
    expect(result.success).toBe(true)
  })

  it('refuse une enveloppe d’erreur sans code connu', () => {
    const result = apiErrorSchema.safeParse({
      error: { code: 'UNKNOWN', message: 'Erreur' },
    })
    expect(result.success).toBe(false)
  })
})
