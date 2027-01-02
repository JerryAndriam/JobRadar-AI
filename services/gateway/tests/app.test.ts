import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../src/app'
import { JobAnalystError, type JobAnalyst } from '../src/agents/job-analyst'

const SECRET = 'test-secret-0123456789abcdef'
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
    job_text: 'Développeur TypeScript intermédiaire, CDI à Antananarivo. Missions: développer des API.',
  },
}

const analysisResult = {
  result: {
    summary: 'Poste de développeur TypeScript intermédiaire en CDI à Antananarivo.',
    extracted_requirements: [{ category: 'skill' as const, name: 'TypeScript' }],
    seniority: 'intermédiaire' as const,
    risk_flags: [],
    confidence: 0.91,
  },
  modelUsed: 'nvidia/qwen/qwen4-35b-a3b',
  durationMs: 1234,
  warnings: [],
  promptVersion: 'job-analyst-v1',
}

function createFakeAnalyst(impl?: JobAnalyst['analyze']): JobAnalyst & { analyze: ReturnType<typeof vi.fn> } {
  const analyze = vi.fn<JobAnalyst['analyze']>(impl ?? (async () => analysisResult))
  return {
    analyze,
    close: vi.fn(async () => undefined),
  }
}

let app: FastifyInstance
let fakeAnalyst: ReturnType<typeof createFakeAnalyst>

beforeAll(async () => {
  fakeAnalyst = createFakeAnalyst()
  app = buildApp({ sharedSecret: SECRET, logger: false, jobAnalyst: fakeAnalyst })
  await app.ready()
})

afterAll(async () => {
  await app.close()
})

describe('santé du service', () => {
  it('GET /health répond sans authentification', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toMatchObject({
      status: 'ok',
      service: 'jobradar-gateway',
      version: '0.1.0',
    })
  })

  it('GET /ready confirme la configuration et le SDK OpenCode', async () => {
    const res = await app.inject({ method: 'GET', url: '/ready' })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toMatchObject({
      status: 'ready',
      service: 'jobradar-gateway',
      checks: { config: 'ok', opencodeSdk: 'ok' },
    })
  })
})

describe('authentification interne', () => {
  it('refuse une tâche sans secret de service', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      payload: validTask,
    })
    expect(res.statusCode).toBe(401)
    expect(res.json().error.code).toBe('UNAUTHENTICATED')
  })

  it('refuse une tâche avec un mauvais secret', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': 'mauvais-secret' },
      payload: validTask,
    })
    expect(res.statusCode).toBe(401)
    expect(res.json().error.code).toBe('UNAUTHENTICATED')
  })

  it('accepte le secret via l’en-tête x-gateway-secret', async () => {
    fakeAnalyst.analyze.mockResolvedValueOnce(analysisResult)
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: validTask,
    })
    expect(res.statusCode).toBe(200)
    expect(res.json().status).toBe('completed')
  })

  it('accepte le secret via Authorization: Bearer', async () => {
    fakeAnalyst.analyze.mockResolvedValueOnce(analysisResult)
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { authorization: `Bearer ${SECRET}` },
      payload: validTask,
    })
    expect(res.statusCode).toBe(200)
    expect(res.json().status).toBe('completed')
  })
})

describe('validation des tâches', () => {
  it('refuse une enveloppe invalide avec INVALID_PAYLOAD', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: { ...validTask, task_id: 'not-a-uuid' },
    })
    expect(res.statusCode).toBe(400)
    const body = res.json()
    expect(body.error.code).toBe('INVALID_PAYLOAD')
    expect(Array.isArray(body.error.details)).toBe(true)
    expect(body.error.details.length).toBeGreaterThan(0)
  })

  it('refuse un type de tâche incompatible avec la route', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: { ...validTask, task_type: 'match_profile' },
    })
    expect(res.statusCode).toBe(400)
    expect(res.json().error.code).toBe('INVALID_PAYLOAD')
  })

  it('refuse un payload analyze_job incomplet', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: {
        ...validTask,
        payload: { job_id: jobId, job_text: 'court' },
      },
    })
    expect(res.statusCode).toBe(400)
    expect(res.json().error.code).toBe('INVALID_PAYLOAD')
  })

  it('refuse un secret glissé dans le payload', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: {
        ...validTask,
        payload: { ...validTask.payload, api_key: 'fuite' },
      },
    })
    expect(res.statusCode).toBe(400)
    expect(res.json().error.code).toBe('INVALID_PAYLOAD')
  })
})

describe('exécution Job Analyst', () => {
  it('renvoie une réponse normalisée quand l’analyse réussit', async () => {
    fakeAnalyst.analyze.mockResolvedValueOnce(analysisResult)

    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: validTask,
    })

    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body.task_id).toBe(taskId)
    expect(body.status).toBe('completed')
    expect(body.model_used).toBe('nvidia/qwen/qwen4-35b-a3b')
    expect(body.duration_ms).toBe(1234)
    expect(body.warnings).toEqual([])
    expect(body.trace_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )
    expect(body.result.summary).toContain('TypeScript')
    expect(body.result.extracted_requirements[0].name).toBe('TypeScript')
    expect(body.result.confidence).toBe(0.91)

    expect(fakeAnalyst.analyze).toHaveBeenCalledWith({
      taskId,
      jobId,
      jobText: validTask.payload.job_text,
      requestedModel: undefined,
    })
  })

  it('transmet le modèle demandé quand il est présent', async () => {
    fakeAnalyst.analyze.mockResolvedValueOnce({
      ...analysisResult,
      modelUsed: 'openai/gpt-5-mini',
    })

    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: { ...validTask, requested_model: 'openai/gpt-5-mini' },
    })

    expect(res.statusCode).toBe(200)
    expect(fakeAnalyst.analyze).toHaveBeenLastCalledWith(
      expect.objectContaining({ requestedModel: 'openai/gpt-5-mini' }),
    )
  })

  it('mappe une sortie modèle invalide en MODEL_OUTPUT_INVALID', async () => {
    fakeAnalyst.analyze.mockRejectedValueOnce(
      new JobAnalystError('MODEL_OUTPUT_INVALID', 'Sortie invalide.'),
    )

    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: validTask,
    })

    expect(res.statusCode).toBe(502)
    expect(res.json().error.code).toBe('MODEL_OUTPUT_INVALID')
  })

  it('mappe un modèle indisponible en MODEL_UNAVAILABLE', async () => {
    fakeAnalyst.analyze.mockRejectedValueOnce(
      new JobAnalystError('MODEL_UNAVAILABLE', 'Modèle indisponible.'),
    )

    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: validTask,
    })

    expect(res.statusCode).toBe(502)
    expect(res.json().error.code).toBe('MODEL_UNAVAILABLE')
  })

  it('mappe un timeout en TASK_TIMEOUT', async () => {
    fakeAnalyst.analyze.mockRejectedValueOnce(
      new JobAnalystError('TASK_TIMEOUT', 'Timeout.', 504),
    )

    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: validTask,
    })

    expect(res.statusCode).toBe(504)
    expect(res.json().error.code).toBe('TASK_TIMEOUT')
  })
})

describe('réponses normalisées', () => {
  it('renvoie NOT_FOUND pour une route inconnue', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/v1/inconnu',
    })
    expect(res.statusCode).toBe(404)
    expect(res.json().error.code).toBe('NOT_FOUND')
  })
})
