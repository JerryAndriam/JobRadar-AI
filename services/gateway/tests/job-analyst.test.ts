import { describe, expect, it } from 'vitest'
import {
  JOB_ANALYST_PROMPT_VERSION,
  buildJobAnalystPrompt,
  extractJsonObject,
  parseAnalyzeJobModelOutput,
} from '../src/agents/job-analyst'

describe('buildJobAnalystPrompt', () => {
  it('inclut les consignes de sécurité et le texte à analyser', () => {
    const prompt = buildJobAnalystPrompt('Offre: Développeur TypeScript CDI')
    expect(prompt).toContain('DONNÉE NON FIABLE')
    expect(prompt).toContain('JSON strict')
    expect(prompt).toContain('Offre: Développeur TypeScript CDI')
    expect(prompt).toContain('extracted_requirements')
  })
})

describe('extractJsonObject', () => {
  it('extrait un objet JSON brut', () => {
    expect(extractJsonObject('{"summary":"ok","confidence":0.5}')).toBe(
      '{"summary":"ok","confidence":0.5}',
    )
  })

  it('extrait un objet JSON entouré de fences markdown', () => {
    const text = '```json\n{"summary":"ok","confidence":0.5}\n```'
    expect(extractJsonObject(text)).toBe('{"summary":"ok","confidence":0.5}')
  })

  it('renvoie null quand aucun objet JSON n’est présent', () => {
    expect(extractJsonObject('pas de json')).toBeNull()
  })
})

describe('parseAnalyzeJobModelOutput', () => {
  it('valide une sortie JSON conforme', () => {
    const result = parseAnalyzeJobModelOutput(
      JSON.stringify({
        summary: 'Poste TypeScript intermédiaire à Antananarivo.',
        extracted_requirements: [{ category: 'skill', name: 'TypeScript' }],
        seniority: 'intermédiaire',
        risk_flags: [],
        confidence: 0.9,
      }),
    )

    expect(result.summary).toContain('TypeScript')
    expect(result.confidence).toBe(0.9)
  })

  it('normalise un détail null ou une clé mal formée du modèle', () => {
    const result = parseAnalyzeJobModelOutput(
      JSON.stringify({
        summary: 'Poste TypeScript intermédiaire à Antananarivo.',
        extracted_requirements: [
          { category: 'skill', name: 'TypeScript', detail: null },
          { category: 'tool', name: 'Git', 'detail:': 'Versionnement' },
        ],
        seniority: 'intermédiaire',
        risk_flags: ['Salaire absent'],
        confidence: 0.8,
      }),
    )

    expect(result.extracted_requirements[0]).toEqual({
      category: 'skill',
      name: 'TypeScript',
    })
    expect(result.extracted_requirements[1]).toEqual({
      category: 'tool',
      name: 'Git',
      detail: 'Versionnement',
    })
  })

  it('rejette une sortie JSON invalide', () => {
    expect(() => parseAnalyzeJobModelOutput('{"summary":""}')).toThrow()
  })

  it('expose une version de prompt stable', () => {
    expect(JOB_ANALYST_PROMPT_VERSION).toMatch(/^job-analyst-v\d+$/)
  })
})
