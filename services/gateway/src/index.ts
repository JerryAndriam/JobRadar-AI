import { buildApp } from './app.js'
import { loadConfig } from './config.js'

const config = loadConfig()
const app = buildApp({
  sharedSecret: config.gatewaySharedSecret,
  logger: { level: config.logLevel },
})

async function shutdown(signal: string): Promise<void> {
  app.log.info({ signal }, 'arrêt de la Gateway demandé')
  try {
    await app.close()
    process.exit(0)
  } catch (error) {
    app.log.error({ err: error }, 'échec de l’arrêt propre')
    process.exit(1)
  }
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM')
})
process.on('SIGINT', () => {
  void shutdown('SIGINT')
})

try {
  await app.listen({ port: config.port, host: config.host })
} catch (error) {
  app.log.error({ err: error }, 'la Gateway n’a pas pu démarrer')
  process.exit(1)
}
