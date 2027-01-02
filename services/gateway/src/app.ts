import { randomUUID, timingSafeEqual } from 'node:crypto'
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyRequest,
  type FastifyServerOptions,
} from 'fastify'
import rateLimit from '@fastify/rate-limit'
import {
  analyzeJobPayloadSchema,
  taskRequestSchema,
  taskResponseSchema,
  type ApiError,
} from '@jobradar/contracts'
import { JobAnalystError, type JobAnalyst } from './agents/job-analyst.js'
import { getOpenCodeSdkInfo } from './opencode.js'

export const SERVICE_NAME = 'jobradar-gateway'
export const SERVICE_VERSION = '0.1.0'

export interface BuildAppOptions {
  sharedSecret: string
  logger?: FastifyServerOptions['logger']
  jobAnalyst?: JobAnalyst
}

interface ValidationIssue {
  path: string
  code: string
  message: string
}

function buildError(
  code: ApiError['error']['code'],
  message: string,
  traceId: string,
  details?: ValidationIssue[],
): ApiError {
  return {
    error: {
      code,
      message,
      trace_id: traceId,
      ...(details ? { details } : {}),
    },
  }
}

function extractProvidedSecret(request: FastifyRequest): string | undefined {
  const headerSecret = request.headers['x-gateway-secret']
  if (typeof headerSecret === 'string' && headerSecret.length > 0) {
    return headerSecret
  }

  const authorization = request.headers.authorization
  if (typeof authorization === 'string' && authorization.startsWith('Bearer ')) {
    return authorization.slice('Bearer '.length)
  }
  return undefined
}

function isAuthorized(request: FastifyRequest, expectedSecret: string): boolean {
  const provided = extractProvidedSecret(request)
  if (!provided) {
    return false
  }
  const providedBuffer = Buffer.from(provided)
  const expectedBuffer = Buffer.from(expectedSecret)
  if (providedBuffer.length !== expectedBuffer.length) {
    return false
  }
  return timingSafeEqual(providedBuffer, expectedBuffer)
}

function formatIssues(issues: readonly { path: PropertyKey[]; code: string; message: string }[]): ValidationIssue[] {
  return issues.map((issue) => ({
    path: issue.path.map((segment) => String(segment)).join('.'),
    code: issue.code,
    message: issue.message,
  }))
}

function statusCodeForJobAnalystError(error: JobAnalystError): number {
  return error.statusCode
}

export function buildApp(options: BuildAppOptions): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? true,
    bodyLimit: 1024 * 1024,
  })

  void app.register(rateLimit, {
    max: 120,
    timeWindow: '1 minute',
  })

  app.setNotFoundHandler((_request, reply) => {
    const traceId = randomUUID()
    return reply
      .code(404)
      .send(buildError('NOT_FOUND', 'Ressource introuvable.', traceId))
  })

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const traceId = randomUUID()
    const statusCode = error.statusCode ?? 500

    if (statusCode === 400 || statusCode === 415) {
      return reply
        .code(400)
        .send(buildError('INVALID_PAYLOAD', 'Corps de requête illisible ou invalide.', traceId))
    }
    if (statusCode === 413) {
      return reply
        .code(413)
        .send(buildError('INVALID_PAYLOAD', 'Corps de requête trop volumineux.', traceId))
    }

    request.log.error({ err: error, trace_id: traceId }, 'unhandled gateway error')
    return reply
      .code(statusCode >= 400 && statusCode < 500 ? statusCode : 500)
      .send(buildError('INTERNAL_ERROR', 'Erreur interne du service.', traceId))
  })

  app.get('/health', async () => ({
    status: 'ok',
    service: SERVICE_NAME,
    version: SERVICE_VERSION,
    timestamp: new Date().toISOString(),
  }))

  app.get('/ready', async () => {
    const sdk = getOpenCodeSdkInfo()
    return {
      status: 'ready',
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      checks: {
        config: 'ok',
        opencodeSdk: 'ok',
      },
      sdk: {
        package: sdk.packageName,
        version: sdk.version,
      },
    }
  })

  app.post('/v1/tasks/analyze-job', async (request, reply) => {
    const traceId = randomUUID()

    if (!isAuthorized(request, options.sharedSecret)) {
      return reply
        .code(401)
        .send(
          buildError(
            'UNAUTHENTICATED',
            'Secret de service absent ou invalide.',
            traceId,
          ),
        )
    }

    const envelope = taskRequestSchema.safeParse(request.body)
    if (!envelope.success) {
      return reply
        .code(400)
        .send(
          buildError(
            'INVALID_PAYLOAD',
            'Enveloppe de tâche invalide.',
            traceId,
            formatIssues(envelope.error.issues),
          ),
        )
    }

    if (envelope.data.task_type !== 'analyze_job') {
      return reply
        .code(400)
        .send(
          buildError(
            'INVALID_PAYLOAD',
            'Le type de tâche doit être analyze_job pour cette route.',
            traceId,
          ),
        )
    }

    const payload = analyzeJobPayloadSchema.safeParse(envelope.data.payload)
    if (!payload.success) {
      return reply
        .code(400)
        .send(
          buildError(
            'INVALID_PAYLOAD',
            'Payload analyze_job invalide.',
            traceId,
            formatIssues(payload.error.issues),
          ),
        )
    }

    if (!options.jobAnalyst) {
      return reply
        .code(503)
        .send(
          buildError(
            'MODEL_UNAVAILABLE',
            "L'agent Job Analyst n'est pas configuré.",
            traceId,
          ),
        )
    }

    try {
      const analysis = await options.jobAnalyst.analyze({
        taskId: envelope.data.task_id,
        jobId: payload.data.job_id,
        jobText: payload.data.job_text,
        requestedModel: envelope.data.requested_model,
      })

      const response = taskResponseSchema.parse({
        task_id: envelope.data.task_id,
        status: 'completed',
        model_used: analysis.modelUsed,
        duration_ms: analysis.durationMs,
        result: analysis.result,
        warnings: analysis.warnings,
        trace_id: traceId,
      })

      request.log.info(
        {
          correlation_id: envelope.data.correlation_id,
          task_id: envelope.data.task_id,
          task_type: envelope.data.task_type,
          trace_id: traceId,
          model_used: analysis.modelUsed,
          duration_ms: analysis.durationMs,
        },
        'analyze_job completed',
      )

      return reply.code(200).send(response)
    } catch (error) {
      if (error instanceof JobAnalystError) {
        request.log.warn(
          {
            err: error,
            correlation_id: envelope.data.correlation_id,
            task_id: envelope.data.task_id,
            trace_id: traceId,
            code: error.code,
          },
          'analyze_job failed',
        )
        return reply
          .code(statusCodeForJobAnalystError(error))
          .send(buildError(error.code, error.message, traceId))
      }

      request.log.error(
        {
          err: error,
          correlation_id: envelope.data.correlation_id,
          task_id: envelope.data.task_id,
          trace_id: traceId,
        },
        'analyze_job failed unexpectedly',
      )
      return reply
        .code(500)
        .send(buildError('INTERNAL_ERROR', 'Erreur interne du service.', traceId))
    }
  })

  return app
}
