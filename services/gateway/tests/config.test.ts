import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config'

const validEnv = {
  GATEWAY_SHARED_SECRET: 'un-secret-de-service-suffisamment-long',
}

describe('loadConfig', () => {
  it('applique les valeurs par défaut en développement', () => {
    const config = loadConfig(validEnv)
    expect(config).toMatchObject({
      port: 3001,
      host: '0.0.0.0',
      nodeEnv: 'development',
      logLevel: 'info',
      gatewaySharedSecret: validEnv.GATEWAY_SHARED_SECRET,
    })
  })

  it('lit PORT, HOST, NODE_ENV et LOG_LEVEL depuis l’environnement', () => {
    const config = loadConfig({
      ...validEnv,
      PORT: '4010',
      HOST: '127.0.0.1',
      NODE_ENV: 'production',
      LOG_LEVEL: 'warn',
    })
    expect(config).toMatchObject({
      port: 4010,
      host: '127.0.0.1',
      nodeEnv: 'production',
      logLevel: 'warn',
    })
  })

  it('utilise un modèle par défaut et accepte GATEWAY_MODEL', () => {
    expect(loadConfig(validEnv).gatewayModel).toBe('nvidia/qwen/qwen4-35b-a3b')
    expect(
      loadConfig({ ...validEnv, GATEWAY_MODEL: 'openai/gpt-5-mini' }).gatewayModel,
    ).toBe('openai/gpt-5-mini')
  })

  it('refuse un modèle explicitement vide', () => {
    expect(() => loadConfig({ ...validEnv, GATEWAY_MODEL: '   ' })).toThrow(/GATEWAY_MODEL/)
  })

  it('refuse un secret absent', () => {
    expect(() => loadConfig({})).toThrow(/GATEWAY_SHARED_SECRET/)
  })

  it('refuse un secret trop court', () => {
    expect(() => loadConfig({ GATEWAY_SHARED_SECRET: 'court' })).toThrow(
      /GATEWAY_SHARED_SECRET/,
    )
  })

  it('refuse un port invalide', () => {
    expect(() =>
      loadConfig({ ...validEnv, PORT: 'abc' }),
    ).toThrow(/PORT/)
    expect(() =>
      loadConfig({ ...validEnv, PORT: '70000' }),
    ).toThrow(/PORT/)
  })
})
