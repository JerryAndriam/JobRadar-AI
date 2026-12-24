export default defineEventHandler(() => {
  return {
    status: 'ok',
    service: 'jobradar-web',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
  }
})
