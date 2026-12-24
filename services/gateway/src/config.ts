export interface GatewayConfig {
  port: number
  host: string
  nodeEnv: string
  logLevel: string
  gatewaySharedSecret: string
}

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const
const MIN_SECRET_LENGTH = 16

function parsePort(raw: string): number {
  const trimmed = raw.trim()
  const port = Number(trimmed)
  if (!Number.isInteger(port) || port < 1 || port > 65535 || String(port) !== trimmed) {
    throw new Error(`PORT invalide : "${raw}" (entier attendu entre 1 et 65535).`)
  }
  return port
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): GatewayConfig {
  const secret = env.GATEWAY_SHARED_SECRET?.trim()
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `GATEWAY_SHARED_SECRET est requis (${MIN_SECRET_LENGTH} caractères minimum).`,
    )
  }

  const logLevel = (env.LOG_LEVEL?.trim() || 'info').toLowerCase()
  if (!(LOG_LEVELS as readonly string[]).includes(logLevel)) {
    throw new Error(
      `LOG_LEVEL invalide : "${logLevel}". Valeurs acceptées : ${LOG_LEVELS.join(', ')}.`,
    )
  }

  return {
    port: parsePort(env.PORT?.trim() || '3001'),
    host: env.HOST?.trim() || '0.0.0.0',
    nodeEnv: env.NODE_ENV?.trim() || 'development',
    logLevel,
    gatewaySharedSecret: secret,
  }
}
