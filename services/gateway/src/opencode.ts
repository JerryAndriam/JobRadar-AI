import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as opencodeSdk from '@opencode/sdk'

export interface OpenCodeSdkInfo {
  packageName: string
  version: string
  exportCount: number
}

let cachedInfo: OpenCodeSdkInfo | undefined

/**
 * Vérifie que le SDK OpenCode embarqué est importable dans ce processus
 * et retourne sa version réelle (package.json du paquet résolu).
 */
export function getOpenCodeSdkInfo(): OpenCodeSdkInfo {
  if (cachedInfo) {
    return cachedInfo
  }

  const entryPath = fileURLToPath(import.meta.resolve('@opencode/sdk'))
  const packageJsonPath = resolve(dirname(entryPath), '..', 'package.json')
  const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
    name?: string
    version?: string
  }

  const exportCount = Object.keys(opencodeSdk).length
  if (exportCount === 0) {
    throw new Error("Le SDK OpenCode n'expose aucun symbole.")
  }

  cachedInfo = {
    packageName: pkg.name ?? '@opencode/sdk',
    version: pkg.version ?? 'unknown',
    exportCount,
  }
  return cachedInfo
}
