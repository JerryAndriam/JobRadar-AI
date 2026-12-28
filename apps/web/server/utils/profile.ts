export type ProfilePreferences = {
  target_roles: string[]
  contract_types: string[]
  locations: string[]
  remote: string
  mobility: string
  objectives: string
  salary_min: number | null
  salary_max: number | null
  notes: string
}

export type ProfileEducation = {
  institution: string
  degree: string
  field_of_study: string
  start_date: string
  end_date: string
  is_current: boolean
  description: string
}

export type ProfileProject = {
  name: string
  role: string
  url: string
  start_date: string
  end_date: string
  is_current: boolean
  description: string
  technologies: string[]
}

export type ProfilePayload = {
  profile: {
    full_name: string
    contact_email: string
    phone: string
    location: string
    portfolio_url: string
    github_url: string
    summary: string
    years_experience: number | null
    languages: string[]
    preferences: ProfilePreferences
  }
  skills: Array<{
    skill_name: string
    level: string
    years_experience: number | null
    category: string
  }>
  experiences: Array<{
    employer: string
    role: string
    start_date: string
    end_date: string
    is_current: boolean
    description: string
    skills: string[]
  }>
  education: ProfileEducation[]
  projects: ProfileProject[]
}

export type NormalizedProfile = {
  id: string
  user_id: string
  full_name: string
  contact_email: string
  phone: string
  location: string
  portfolio_url: string
  github_url: string
  summary: string
  years_experience: number | null
  languages: string[]
  preferences: ProfilePreferences
  created_at: string
  updated_at: string
}

function asString(value: unknown, max = 500): string {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, max)
}

function asOptionalString(value: unknown, max = 500): string | null {
  const v = asString(value, max)
  return v ? v : null
}

function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function asStringArray(value: unknown, maxItems = 30, maxLen = 80): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (typeof item !== 'string') continue
    const v = item.trim().slice(0, maxLen)
    if (!v) continue
    const key = v.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(v)
    if (out.length >= maxItems) break
  }
  return out
}

function asObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>
  return {}
}

function asBoolean(value: unknown): boolean {
  return value === true
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

type ParsedDate = {
  value: string
  invalid: boolean
}

function parseDateInput(value: unknown): ParsedDate {
  if (value === null || value === undefined) return { value: '', invalid: false }
  if (typeof value !== 'string') return { value: '', invalid: true }
  const trimmed = value.trim()
  if (!trimmed) return { value: '', invalid: false }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return { value: '', invalid: true }

  const [year, month, day] = trimmed.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return { value: '', invalid: true }
  }
  return { value: trimmed, invalid: false }
}

export function normalizeProfileRow(row: Record<string, unknown>): NormalizedProfile {
  const prefs = asObject(row.preferences)
  return {
    id: asString(row.id, 100),
    user_id: asString(row.user_id, 100),
    full_name: asString(row.full_name, 160),
    contact_email: asString(row.contact_email, 254),
    phone: asString(row.phone, 60),
    location: asString(row.location, 160),
    portfolio_url: asString(row.portfolio_url, 500),
    github_url: asString(row.github_url, 500),
    summary: asString(row.summary, 4000),
    years_experience: asNumber(row.years_experience),
    languages: asStringArray(row.languages, 20, 60),
    preferences: {
      target_roles: asStringArray(prefs.target_roles, 20, 100),
      contract_types: asStringArray(prefs.contract_types, 10, 40),
      locations: asStringArray(prefs.locations, 20, 100),
      remote: asString(prefs.remote, 60),
      mobility: asString(prefs.mobility, 120),
      objectives: asString(prefs.objectives, 2000),
      salary_min: asNumber(prefs.salary_min),
      salary_max: asNumber(prefs.salary_max),
      notes: asString(prefs.notes, 2000),
    },
    created_at: asString(row.created_at, 60),
    updated_at: asString(row.updated_at, 60),
  }
}

export function normalizeSkillRow(row: Record<string, unknown>) {
  return {
    id: asString(row.id, 100),
    skill_name: asString(row.skill_name, 100),
    level: asString(row.level, 60),
    years_experience: asNumber(row.years_experience),
    category: asString(row.category, 80),
  }
}

export function normalizeExperienceRow(row: Record<string, unknown>) {
  return {
    id: asString(row.id, 100),
    employer: asString(row.employer, 160),
    role: asString(row.role, 160),
    start_date: asString(row.start_date, 20),
    end_date: asString(row.end_date, 20),
    is_current: Boolean(row.is_current),
    description: asString(row.description, 4000),
    skills: asStringArray(row.skills, 30, 80),
  }
}

export function normalizeEducationRow(row: Record<string, unknown>) {
  return {
    id: asString(row.id, 100),
    institution: asString(row.institution, 200),
    degree: asString(row.degree, 200),
    field_of_study: asString(row.field_of_study, 200),
    start_date: asString(row.start_date, 20),
    end_date: asString(row.end_date, 20),
    is_current: Boolean(row.is_current),
    description: asString(row.description, 4000),
  }
}

export function normalizeProjectRow(row: Record<string, unknown>) {
  return {
    id: asString(row.id, 100),
    name: asString(row.name, 200),
    role: asString(row.role, 160),
    url: asString(row.url, 500),
    start_date: asString(row.start_date, 20),
    end_date: asString(row.end_date, 20),
    is_current: Boolean(row.is_current),
    description: asString(row.description, 4000),
    technologies: asStringArray(row.technologies, 30, 80),
  }
}

export function parseProfilePayload(body: unknown): { data?: ProfilePayload; errors: string[] } {
  const errors: string[] = []
  const root = asObject(body)
  const p = asObject(root.profile)
  const prefs = asObject(p.preferences)

  const years = asNumber(p.years_experience)
  if (p.years_experience !== undefined && p.years_experience !== null && p.years_experience !== '' && years === null) {
    errors.push("Le nombre d'années d'expérience est invalide.")
  }
  if (years !== null && (years < 0 || years > 60)) {
    errors.push("Le nombre d'années d'expérience doit être entre 0 et 60.")
  }

  const salaryMin = asNumber(prefs.salary_min)
  const salaryMax = asNumber(prefs.salary_max)
  if (prefs.salary_min !== undefined && prefs.salary_min !== null && prefs.salary_min !== '' && salaryMin === null) {
    errors.push('Le salaire minimum est invalide.')
  }
  if (prefs.salary_max !== undefined && prefs.salary_max !== null && prefs.salary_max !== '' && salaryMax === null) {
    errors.push('Le salaire maximum est invalide.')
  }

  const skillsInput = Array.isArray(root.skills) ? root.skills : []
  const skills = skillsInput
    .map((item) => {
      const s = asObject(item)
      const name = asString(s.skill_name, 100)
      const yearsExp = asNumber(s.years_experience)
      return {
        skill_name: name,
        level: asString(s.level, 60),
        years_experience: yearsExp !== null && yearsExp >= 0 && yearsExp <= 60 ? yearsExp : null,
        category: asString(s.category, 80),
      }
    })
    .filter((s) => s.skill_name)

  // dedupe by normalized name
  const seen = new Set<string>()
  const dedupedSkills = skills.filter((s) => {
    const key = s.skill_name.toLowerCase().replace(/\s+/g, ' ').trim()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  const experiencesInput = Array.isArray(root.experiences) ? root.experiences : []
  const experiencesWithMeta = experiencesInput
    .map((item) => {
      const e = asObject(item)
      const start = parseDateInput(e.start_date)
      const end = parseDateInput(e.end_date)
      const isCurrent = asBoolean(e.is_current)
      return {
        experience: {
          employer: asString(e.employer, 160),
          role: asString(e.role, 160),
          start_date: start.value,
          end_date: isCurrent ? '' : end.value,
          is_current: isCurrent,
          description: asString(e.description, 4000),
          skills: asStringArray(e.skills, 30, 80),
        },
        invalidStart: start.invalid,
        invalidEnd: !isCurrent && end.invalid,
      }
    })
    .filter((entry) => entry.experience.employer || entry.experience.role || entry.experience.description)

  for (const [index, entry] of experiencesWithMeta.entries()) {
    const exp = entry.experience
    if (entry.invalidStart) {
      errors.push(`L'expérience ${index + 1} a une date de début invalide (format AAAA-MM-JJ).`)
    }
    if (entry.invalidEnd) {
      errors.push(`L'expérience ${index + 1} a une date de fin invalide (format AAAA-MM-JJ).`)
    }
    if (!exp.employer) errors.push(`L'expérience ${index + 1} doit avoir un employeur.`)
    if (!exp.role) errors.push(`L'expérience ${index + 1} doit avoir un intitulé de poste.`)
    if (exp.start_date && exp.end_date && exp.end_date < exp.start_date) {
      errors.push(`L'expérience ${index + 1} a une date de fin antérieure à la date de début.`)
    }
  }

  const experiences = experiencesWithMeta.map((entry) => entry.experience)

  const educationInput = Array.isArray(root.education) ? root.education : []
  const educationWithMeta = educationInput
    .map((item) => {
      const e = asObject(item)
      const start = parseDateInput(e.start_date)
      const end = parseDateInput(e.end_date)
      const isCurrent = asBoolean(e.is_current)
      return {
        education: {
          institution: asString(e.institution, 200),
          degree: asString(e.degree, 200),
          field_of_study: asString(e.field_of_study, 200),
          start_date: start.value,
          end_date: isCurrent ? '' : end.value,
          is_current: isCurrent,
          description: asString(e.description, 4000),
        },
        invalidStart: start.invalid,
        invalidEnd: !isCurrent && end.invalid,
      }
    })
    .filter(
      (entry) =>
        entry.education.institution ||
        entry.education.degree ||
        entry.education.field_of_study ||
        entry.education.description,
    )

  for (const [index, entry] of educationWithMeta.entries()) {
    const edu = entry.education
    if (entry.invalidStart) {
      errors.push(`La formation ${index + 1} a une date de début invalide (format AAAA-MM-JJ).`)
    }
    if (entry.invalidEnd) {
      errors.push(`La formation ${index + 1} a une date de fin invalide (format AAAA-MM-JJ).`)
    }
    if (!edu.institution) errors.push(`La formation ${index + 1} doit avoir un établissement.`)
    if (!edu.degree) errors.push(`La formation ${index + 1} doit avoir un diplôme ou une formation.`)
    if (edu.start_date && edu.end_date && edu.end_date < edu.start_date) {
      errors.push(`La formation ${index + 1} a une date de fin antérieure à la date de début.`)
    }
  }

  const education = educationWithMeta.map((entry) => entry.education)

  const projectsInput = Array.isArray(root.projects) ? root.projects : []
  const projectsWithMeta = projectsInput
    .map((item) => {
      const e = asObject(item)
      const start = parseDateInput(e.start_date)
      const end = parseDateInput(e.end_date)
      const isCurrent = asBoolean(e.is_current)
      return {
        project: {
          name: asString(e.name, 200),
          role: asString(e.role, 160),
          url: asString(e.url, 500),
          start_date: start.value,
          end_date: isCurrent ? '' : end.value,
          is_current: isCurrent,
          description: asString(e.description, 4000),
          technologies: asStringArray(e.technologies, 30, 80),
        },
        invalidStart: start.invalid,
        invalidEnd: !isCurrent && end.invalid,
      }
    })
    .filter(
      (entry) =>
        entry.project.name ||
        entry.project.role ||
        entry.project.url ||
        entry.project.description ||
        entry.project.technologies.length > 0,
    )

  for (const [index, entry] of projectsWithMeta.entries()) {
    const project = entry.project
    if (entry.invalidStart) {
      errors.push(`Le projet ${index + 1} a une date de début invalide (format AAAA-MM-JJ).`)
    }
    if (entry.invalidEnd) {
      errors.push(`Le projet ${index + 1} a une date de fin invalide (format AAAA-MM-JJ).`)
    }
    if (!project.name) errors.push(`Le projet ${index + 1} doit avoir un nom.`)
    if (project.url && !isHttpUrl(project.url)) {
      errors.push(`Le projet ${index + 1} doit avoir une URL http(s) valide.`)
    }
    if (project.start_date && project.end_date && project.end_date < project.start_date) {
      errors.push(`Le projet ${index + 1} a une date de fin antérieure à la date de début.`)
    }
  }

  const projects = projectsWithMeta.map((entry) => entry.project)

  const contactEmail = asString(p.contact_email, 254)
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    errors.push("L'adresse e-mail de contact est invalide.")
  }

  const portfolioUrl = asString(p.portfolio_url, 500)
  const githubUrl = asString(p.github_url, 500)
  if (portfolioUrl && !isHttpUrl(portfolioUrl)) {
    errors.push('Le lien portfolio/site web doit être une URL http(s) valide.')
  }
  if (githubUrl && !isHttpUrl(githubUrl)) {
    errors.push('Le lien GitHub doit être une URL http(s) valide.')
  }

  if (errors.length > 0) return { errors }

  return {
    errors: [],
    data: {
      profile: {
        full_name: asString(p.full_name, 160),
        contact_email: contactEmail,
        phone: asString(p.phone, 60),
        location: asString(p.location, 160),
        portfolio_url: portfolioUrl,
        github_url: githubUrl,
        summary: asString(p.summary, 4000),
        years_experience: years !== null && years >= 0 && years <= 60 ? years : null,
        languages: asStringArray(p.languages, 20, 60),
        preferences: {
          target_roles: asStringArray(prefs.target_roles, 20, 100),
          contract_types: asStringArray(prefs.contract_types, 10, 40),
          locations: asStringArray(prefs.locations, 20, 100),
          remote: asString(prefs.remote, 60),
          mobility: asString(prefs.mobility, 120),
          objectives: asString(prefs.objectives, 2000),
          salary_min: salaryMin,
          salary_max: salaryMax,
          notes: asString(prefs.notes, 2000),
        },
      },
      skills: dedupedSkills.slice(0, 60),
      experiences: experiences.slice(0, 30),
      education: education.slice(0, 30),
      projects: projects.slice(0, 30),
    },
  }
}

export function toProfileRow(userId: string, payload: ProfilePayload['profile']) {
  return {
    id: userId,
    user_id: userId,
    full_name: asOptionalString(payload.full_name, 160),
    contact_email: asOptionalString(payload.contact_email, 254),
    phone: asOptionalString(payload.phone, 60),
    location: asOptionalString(payload.location, 160),
    portfolio_url: asOptionalString(payload.portfolio_url, 500),
    github_url: asOptionalString(payload.github_url, 500),
    summary: asOptionalString(payload.summary, 4000),
    years_experience: payload.years_experience,
    languages: payload.languages,
    preferences: payload.preferences,
  }
}

export function toSkillRows(profileId: string, skills: ProfilePayload['skills']) {
  return skills.map((skill) => ({
    profile_id: profileId,
    skill_name: skill.skill_name,
    normalized_name: skill.skill_name.toLowerCase().replace(/\s+/g, ' ').trim(),
    level: asOptionalString(skill.level, 60),
    years_experience: skill.years_experience,
    category: asOptionalString(skill.category, 80),
    source: 'manual',
  }))
}

export function toExperienceRows(profileId: string, experiences: ProfilePayload['experiences']) {
  return experiences.map((exp) => ({
    profile_id: profileId,
    employer: exp.employer,
    role: exp.role,
    start_date: exp.start_date || null,
    end_date: exp.is_current ? null : (exp.end_date || null),
    is_current: exp.is_current,
    description: asOptionalString(exp.description, 4000),
    skills: exp.skills,
  }))
}

export function toEducationRows(profileId: string, education: ProfilePayload['education']) {
  return education.map((item) => ({
    profile_id: profileId,
    institution: item.institution,
    degree: item.degree,
    field_of_study: asOptionalString(item.field_of_study, 200),
    start_date: item.start_date || null,
    end_date: item.is_current ? null : (item.end_date || null),
    is_current: item.is_current,
    description: asOptionalString(item.description, 4000),
  }))
}

export function toProjectRows(profileId: string, projects: ProfilePayload['projects']) {
  return projects.map((project) => ({
    profile_id: profileId,
    name: project.name,
    role: asOptionalString(project.role, 160),
    url: asOptionalString(project.url, 500),
    start_date: project.start_date || null,
    end_date: project.is_current ? null : (project.end_date || null),
    is_current: project.is_current,
    description: asOptionalString(project.description, 4000),
    technologies: project.technologies,
  }))
}
