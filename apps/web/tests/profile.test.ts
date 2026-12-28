import assert from 'node:assert/strict'
import test from 'node:test'
import { parseProfilePayload } from '../server/utils/profile.ts'

function payloadWithExperience(overrides: Record<string, unknown> = {}) {
  return {
    profile: {
      full_name: 'Alice',
      contact_email: 'alice@example.com',
      years_experience: 3,
      languages: ['Français'],
      preferences: {},
    },
    skills: [],
    experiences: [
      {
        employer: 'Acme',
        role: 'Développeuse',
        start_date: '2024-02-29',
        end_date: '',
        is_current: false,
        description: 'Mission',
        skills: [],
        ...overrides,
      },
    ],
  }
}

function payloadWithEducation(overrides: Record<string, unknown> = {}) {
  return {
    profile: {
      full_name: 'Alice',
      contact_email: 'alice@example.com',
      preferences: {},
    },
    skills: [],
    experiences: [],
    education: [
      {
        institution: 'Université d’Antananarivo',
        degree: 'Licence Informatique',
        field_of_study: 'Génie logiciel',
        start_date: '2020-09-01',
        end_date: '2023-06-30',
        is_current: false,
        description: 'Parcours universitaire',
        ...overrides,
      },
    ],
  }
}

function payloadWithProject(overrides: Record<string, unknown> = {}) {
  return {
    profile: {
      full_name: 'Alice',
      contact_email: 'alice@example.com',
      preferences: {},
    },
    skills: [],
    experiences: [],
    projects: [
      {
        name: 'JobRadar AI',
        role: 'Développeuse full-stack',
        url: 'https://example.com/projet',
        start_date: '2024-01-01',
        end_date: '',
        is_current: true,
        description: 'Plateforme de suivi de candidatures',
        technologies: ['Nuxt', 'TypeScript', 'PostgreSQL'],
        ...overrides,
      },
    ],
  }
}

test('refuse une date de calendrier inexistante', () => {
  const result = parseProfilePayload(payloadWithExperience({ start_date: '2024-02-31' }))

  assert.equal(result.data, undefined)
  assert.match(result.errors.join(' '), /date de début invalide/i)
})

test('refuse une date de fin au format invalide', () => {
  const result = parseProfilePayload(payloadWithExperience({ end_date: '2024/03/01' }))

  assert.equal(result.data, undefined)
  assert.match(result.errors.join(' '), /date de fin invalide/i)
})

test('accepte une date valide y compris le 29 février d’une année bissextile', () => {
  const result = parseProfilePayload(payloadWithExperience())

  assert.deepEqual(result.errors, [])
  assert.equal(result.data?.experiences[0]?.start_date, '2024-02-29')
})

test('ignore la disponibilité et l’ancien champ texte formation', () => {
  const result = parseProfilePayload({
    ...payloadWithExperience(),
    profile: {
      ...payloadWithExperience().profile,
      availability: 'Immédiate',
      preferences: { education: 'Ancien texte libre' },
    },
  })

  assert.deepEqual(result.errors, [])
  assert.equal('availability' in (result.data?.profile ?? {}), false)
  assert.equal('education' in (result.data?.profile.preferences ?? {}), false)
})

test('accepte une formation complète', () => {
  const result = parseProfilePayload(payloadWithEducation())

  assert.deepEqual(result.errors, [])
  assert.equal(result.data?.education[0]?.institution, 'Université d’Antananarivo')
  assert.equal(result.data?.education[0]?.degree, 'Licence Informatique')
  assert.equal(result.data?.education[0]?.end_date, '2023-06-30')
})

test('refuse une formation sans établissement ou diplôme', () => {
  const result = parseProfilePayload(
    payloadWithEducation({ institution: '', degree: '', start_date: '', end_date: '' }),
  )

  assert.equal(result.data, undefined)
  assert.match(result.errors.join(' '), /formation 1.*établissement/i)
  assert.match(result.errors.join(' '), /formation 1.*diplôme/i)
})

test('refuse une formation avec des dates invalides ou incohérentes', () => {
  const invalidDate = parseProfilePayload(payloadWithEducation({ start_date: '2023-02-30' }))
  assert.equal(invalidDate.data, undefined)
  assert.match(invalidDate.errors.join(' '), /formation 1.*date de début invalide/i)

  const reversed = parseProfilePayload(
    payloadWithEducation({ start_date: '2024-06-01', end_date: '2023-06-01' }),
  )
  assert.equal(reversed.data, undefined)
  assert.match(reversed.errors.join(' '), /formation 1.*date de fin antérieure/i)
})

test('accepte un projet complet avec technologies', () => {
  const result = parseProfilePayload(payloadWithProject())

  assert.deepEqual(result.errors, [])
  assert.equal(result.data?.projects[0]?.name, 'JobRadar AI')
  assert.deepEqual(result.data?.projects[0]?.technologies, ['Nuxt', 'TypeScript', 'PostgreSQL'])
  assert.equal(result.data?.projects[0]?.url, 'https://example.com/projet')
})

test('refuse un projet sans nom', () => {
  const result = parseProfilePayload(payloadWithProject({ name: ' ' }))

  assert.equal(result.data, undefined)
  assert.match(result.errors.join(' '), /projet 1.*nom/i)
})

test('refuse un lien de projet non http(s)', () => {
  const invalidProtocol = parseProfilePayload(payloadWithProject({ url: 'javascript:alert(1)' }))
  assert.equal(invalidProtocol.data, undefined)
  assert.match(invalidProtocol.errors.join(' '), /projet 1.*url http\(s\)/i)

  const relative = parseProfilePayload(payloadWithProject({ url: 'example.com/projet' }))
  assert.equal(relative.data, undefined)
  assert.match(relative.errors.join(' '), /projet 1.*url http\(s\)/i)
})

test('refuse un projet avec des dates invalides ou incohérentes', () => {
  const invalidDate = parseProfilePayload(
    payloadWithProject({ start_date: '2024-13-01', is_current: false, end_date: '' }),
  )
  assert.equal(invalidDate.data, undefined)
  assert.match(invalidDate.errors.join(' '), /projet 1.*date de début invalide/i)

  const reversed = parseProfilePayload(
    payloadWithProject({
      start_date: '2024-06-01',
      end_date: '2024-01-01',
      is_current: false,
    }),
  )
  assert.equal(reversed.data, undefined)
  assert.match(reversed.errors.join(' '), /projet 1.*date de fin antérieure/i)
})

test('accepte les liens portfolio et GitHub optionnels', () => {
  const empty = parseProfilePayload(payloadWithExperience())
  assert.deepEqual(empty.errors, [])
  assert.equal(empty.data?.profile.portfolio_url, '')
  assert.equal(empty.data?.profile.github_url, '')

  const filled = parseProfilePayload({
    ...payloadWithExperience(),
    profile: {
      ...payloadWithExperience().profile,
      portfolio_url: ' https://portfolio.example.com ',
      github_url: 'https://github.com/alice',
    },
  })
  assert.deepEqual(filled.errors, [])
  assert.equal(filled.data?.profile.portfolio_url, 'https://portfolio.example.com')
  assert.equal(filled.data?.profile.github_url, 'https://github.com/alice')
})

test('refuse des liens portfolio ou GitHub non http(s)', () => {
  const invalidPortfolio = parseProfilePayload({
    ...payloadWithExperience(),
    profile: {
      ...payloadWithExperience().profile,
      portfolio_url: 'javascript:alert(1)',
    },
  })
  assert.equal(invalidPortfolio.data, undefined)
  assert.match(invalidPortfolio.errors.join(' '), /portfolio\/site web.*URL http\(s\) valide/i)

  const invalidGithub = parseProfilePayload({
    ...payloadWithExperience(),
    profile: {
      ...payloadWithExperience().profile,
      github_url: 'github.com/alice',
    },
  })
  assert.equal(invalidGithub.data, undefined)
  assert.match(invalidGithub.errors.join(' '), /GitHub.*URL http\(s\) valide/i)
})
