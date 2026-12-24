import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../src/app'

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
    job_text: 'Développeur TypeScript intermédiaire, CDI à Antananarivo.',
  },
}

let app: FastifyInstance

beforeAll(async () => {
  app = buildApp({ sharedSecret: SECRET, logger: false })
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
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: validTask,
    })
    expect(res.statusCode).toBe(501)
    expect(res.json().error.code).toBe('NOT_IMPLEMENTED')
  })

  it('accepte le secret via Authorization: Bearer', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { authorization: `Bearer ${SECRET}` },
      payload: validTask,
    })
    expect(res.statusCode).toBe(501)
    expect(res.json().error.code).toBe('NOT_IMPLEMENTED')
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

describe('réponses normalisées', () => {
  it('renvoie une trace_id sur la tâche non encore implémentée', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/tasks/analyze-job',
      headers: { 'x-gateway-secret': SECRET },
      payload: validTask,
    })
    const body = res.json()
    expect(body.error.trace_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    )
  })

  it('renvoie NOT_FOUND pour une route inconnue', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/v1/inconnu',
    })
    expect(res.statusCode).toBe(404)
    expect(res.json().error.code).toBe('NOT_FOUND')
  })
})
