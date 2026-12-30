<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/api-error'
import {
  EXPERIENCE_RANGE_OPTIONS,
  numberOrNull,
  rangeToYears,
  yearsToRange,
} from '~/utils/profile-form'

definePageMeta({ layout: 'app' })
useHead({ title: 'Profil · JobRadar AI' })

type ProfileForm = {
  full_name: string
  contact_email: string
  phone: string
  location: string
  portfolio_url: string
  github_url: string
  summary: string
  years_range: string
  languages: string[]
  targetRoles: string[]
  contractTypes: string[]
  locations: string[]
  remote: string
  mobility: string
  objectives: string
  salary_min: string | number
  salary_max: string | number
  notes: string
}

type SkillForm = {
  skill_name: string
  level: string
  years_experience: string | number
  category: string
}

type ExperienceForm = {
  employer: string
  role: string
  start_date: string
  end_date: string
  is_current: boolean
  description: string
  skills: string[]
}

type EducationForm = {
  institution: string
  degree: string
  field_of_study: string
  start_date: string
  end_date: string
  is_current: boolean
  description: string
}

type ProjectForm = {
  name: string
  role: string
  url: string
  start_date: string
  end_date: string
  is_current: boolean
  description: string
  technologies: string[]
}

type ProfileResponse = {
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
    preferences: {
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
  education: Array<{
    institution: string
    degree: string
    field_of_study: string
    start_date: string
    end_date: string
    is_current: boolean
    description: string
  }>
  projects: Array<{
    name: string
    role: string
    url: string
    start_date: string
    end_date: string
    is_current: boolean
    description: string
    technologies: string[]
  }>
}

const { user } = useAuth()

const loading = ref(true)
const saving = ref(false)
const loadError = ref('')
const saveError = ref('')
const saveSuccess = ref(false)
const saveFeedback = ref<HTMLElement | null>(null)
let successTimer: ReturnType<typeof setTimeout> | undefined

function clearSuccessTimer() {
  if (successTimer) {
    clearTimeout(successTimer)
    successTimer = undefined
  }
}

const contractOptions = ['CDI', 'CDD', 'Freelance', 'Stage', 'Alternance']

const form = reactive<ProfileForm>({
  full_name: '',
  contact_email: '',
  phone: '',
  location: '',
  portfolio_url: '',
  github_url: '',
  summary: '',
  years_range: '',
  languages: [],
  targetRoles: [],
  contractTypes: [],
  locations: [],
  remote: '',
  mobility: '',
  objectives: '',
  salary_min: '',
  salary_max: '',
  notes: '',
})

const skills = ref<SkillForm[]>([])
const experiences = ref<ExperienceForm[]>([])
const education = ref<EducationForm[]>([])
const projects = ref<ProjectForm[]>([])

function toTextNumber(value: number | null | undefined): string {
  return value === null || value === undefined || Number.isNaN(value) ? '' : String(value)
}

function applyProfile(data: ProfileResponse) {
  const p = data.profile
  form.full_name = p.full_name || ''
  form.contact_email = p.contact_email || user.value?.email || ''
  form.phone = p.phone || ''
  form.location = p.location || ''
  form.portfolio_url = p.portfolio_url || ''
  form.github_url = p.github_url || ''
  form.summary = p.summary || ''
  form.years_range = yearsToRange(p.years_experience)
  form.languages = Array.isArray(p.languages) ? [...p.languages] : []
  form.targetRoles = Array.isArray(p.preferences?.target_roles)
    ? [...p.preferences.target_roles]
    : []
  form.contractTypes = Array.isArray(p.preferences?.contract_types)
    ? [...p.preferences.contract_types]
    : []
  form.locations = Array.isArray(p.preferences?.locations) ? [...p.preferences.locations] : []
  form.remote = p.preferences?.remote || ''
  form.mobility = p.preferences?.mobility || ''
  form.objectives = p.preferences?.objectives || ''
  form.salary_min = toTextNumber(p.preferences?.salary_min)
  form.salary_max = toTextNumber(p.preferences?.salary_max)
  form.notes = p.preferences?.notes || ''

  skills.value = (data.skills || []).map((s) => ({
    skill_name: s.skill_name || '',
    level: s.level || '',
    years_experience: toTextNumber(s.years_experience),
    category: s.category || '',
  }))

  experiences.value = (data.experiences || []).map((e) => ({
    employer: e.employer || '',
    role: e.role || '',
    start_date: e.start_date || '',
    end_date: e.end_date || '',
    is_current: Boolean(e.is_current),
    description: e.description || '',
    skills: Array.isArray(e.skills) ? [...e.skills] : [],
  }))

  education.value = (data.education || []).map((e) => ({
    institution: e.institution || '',
    degree: e.degree || '',
    field_of_study: e.field_of_study || '',
    start_date: e.start_date || '',
    end_date: e.end_date || '',
    is_current: Boolean(e.is_current),
    description: e.description || '',
  }))

  projects.value = (data.projects || []).map((p) => ({
    name: p.name || '',
    role: p.role || '',
    url: p.url || '',
    start_date: p.start_date || '',
    end_date: p.end_date || '',
    is_current: Boolean(p.is_current),
    description: p.description || '',
    technologies: Array.isArray(p.technologies) ? [...p.technologies] : [],
  }))
}

async function loadProfile() {
  loading.value = true
  loadError.value = ''
  try {
    const data = await $fetch<ProfileResponse>('/api/profile')
    applyProfile(data)
  } catch (err: unknown) {
    loadError.value = getApiErrorMessage(err, 'Impossible de charger le profil.')
  } finally {
    loading.value = false
  }
}

function addSkill() {
  skills.value.push({ skill_name: '', level: '', years_experience: '', category: '' })
}

function removeSkill(index: number) {
  skills.value.splice(index, 1)
}

function addExperience() {
  experiences.value.unshift({
    employer: '',
    role: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
    skills: [],
  })
}

function removeExperience(index: number) {
  experiences.value.splice(index, 1)
}

function addEducation() {
  education.value.unshift({
    institution: '',
    degree: '',
    field_of_study: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
  })
}

function removeEducation(index: number) {
  education.value.splice(index, 1)
}

function addProject() {
  projects.value.unshift({
    name: '',
    role: '',
    url: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
    technologies: [],
  })
}

function removeProject(index: number) {
  projects.value.splice(index, 1)
}

function toggleContractType(value: string) {
  if (form.contractTypes.includes(value)) {
    form.contractTypes = form.contractTypes.filter((item) => item !== value)
  } else {
    form.contractTypes = [...form.contractTypes, value]
  }
}

async function saveProfile() {
  saving.value = true
  saveError.value = ''
  saveSuccess.value = false
  clearSuccessTimer()

  const payload = {
    profile: {
      full_name: form.full_name,
      contact_email: form.contact_email,
      phone: form.phone,
      location: form.location,
      portfolio_url: form.portfolio_url,
      github_url: form.github_url,
      summary: form.summary,
      years_experience: rangeToYears(form.years_range),
      languages: [...form.languages],
      preferences: {
        target_roles: [...form.targetRoles],
        contract_types: [...form.contractTypes],
        locations: [...form.locations],
        remote: form.remote,
        mobility: form.mobility,
        objectives: form.objectives,
        salary_min: numberOrNull(form.salary_min),
        salary_max: numberOrNull(form.salary_max),
        notes: form.notes,
      },
    },
    skills: skills.value
      .map((s) => ({
        skill_name: s.skill_name.trim(),
        level: s.level.trim(),
        years_experience: numberOrNull(s.years_experience),
        category: s.category.trim(),
      }))
      .filter((s) => s.skill_name),
    experiences: experiences.value
      .map((e) => ({
        employer: e.employer.trim(),
        role: e.role.trim(),
        start_date: e.start_date,
        end_date: e.is_current ? '' : e.end_date,
        is_current: e.is_current,
        description: e.description.trim(),
        skills: [...e.skills],
      }))
      .filter((e) => e.employer || e.role || e.description),
    education: education.value
      .map((e) => ({
        institution: e.institution.trim(),
        degree: e.degree.trim(),
        field_of_study: e.field_of_study.trim(),
        start_date: e.start_date,
        end_date: e.is_current ? '' : e.end_date,
        is_current: e.is_current,
        description: e.description.trim(),
      }))
      .filter((e) => e.institution || e.degree || e.field_of_study || e.description),
    projects: projects.value
      .map((p) => ({
        name: p.name.trim(),
        role: p.role.trim(),
        url: p.url.trim(),
        start_date: p.start_date,
        end_date: p.is_current ? '' : p.end_date,
        is_current: p.is_current,
        description: p.description.trim(),
        technologies: [...p.technologies],
      }))
      .filter((p) => p.name || p.role || p.url || p.description || p.technologies.length > 0),
  }

  try {
    const data = await $fetch<ProfileResponse>('/api/profile', {
      method: 'PUT',
      body: payload,
    })
    applyProfile(data)
    saveSuccess.value = true
    await nextTick()
    saveFeedback.value?.scrollIntoView({ block: 'nearest' })
    successTimer = setTimeout(() => {
      saveSuccess.value = false
    }, 4000)
  } catch (err: unknown) {
    saveError.value = getApiErrorMessage(err, 'Impossible d’enregistrer le profil.')
    await nextTick()
    saveFeedback.value?.scrollIntoView({ block: 'nearest' })
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void loadProfile()
})

onBeforeUnmount(clearSuccessTimer)
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Profil"
      title="Profil candidat"
      description="Ces informations guident l’analyse des offres et le calcul de compatibilité."
    >
      <template #actions>
        <button class="btn-primary" type="button" :disabled="loading || saving" @click="saveProfile">
          <AppIcon name="save" :size="16" />
          {{ saving ? 'Enregistrement...' : 'Enregistrer le profil' }}
        </button>
      </template>
    </AppPageHeader>

    <section v-if="loadError" class="error-panel" role="alert" aria-live="assertive">
      <div class="error-panel-head">
        <span class="error-panel-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
            <path d="M12 3.75 20.5 19h-17L12 3.75Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
            <path d="M12 9.5v4.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            <circle cx="12" cy="16.6" r="0.9" fill="currentColor" />
          </svg>
        </span>
        <div class="error-panel-copy">
          <p class="error-panel-title">Impossible de charger le profil</p>
          <p class="error-panel-message">{{ loadError }}</p>
        </div>
      </div>
      <button class="btn-secondary" type="button" @click="loadProfile">
        <AppIcon name="refresh" :size="16" />
        Réessayer
      </button>
    </section>

    <div v-else-if="loading" class="loading-state" aria-busy="true">
      <p class="loading-title">Chargement du profil...</p>
      <p class="loading-text">Récupération de vos informations.</p>
    </div>

    <form v-else class="profile-form" @submit.prevent="saveProfile">
      <div v-if="saveError || saveSuccess" ref="saveFeedback" class="save-feedback">
        <section v-if="saveError" class="error-panel" role="alert" aria-live="assertive">
          <div class="error-panel-head">
            <span class="error-panel-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <path d="M12 3.75 20.5 19h-17L12 3.75Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
                <path d="M12 9.5v4.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                <circle cx="12" cy="16.6" r="0.9" fill="currentColor" />
              </svg>
            </span>
            <div class="error-panel-copy">
              <p class="error-panel-title">Enregistrement impossible</p>
              <p class="error-panel-message">{{ saveError }}</p>
            </div>
          </div>
        </section>

        <section v-else class="success-panel" role="status" aria-live="polite">
          <span class="success-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
              <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <div>
            <p class="success-title">Profil enregistré</p>
            <p class="success-message">Vos informations sont à jour dans votre espace.</p>
          </div>
        </section>
      </div>

      <AppPanel
        title="Informations générales"
        description="Identité, contact et positionnement principal."
        icon="user"
      >
        <div class="fields-grid">
          <label class="field">
            <span class="field-lead"><AppIcon name="user" :size="14" />Nom complet</span>
            <input v-model="form.full_name" type="text" autocomplete="name" placeholder="Votre nom" />
          </label>
          <label class="field">
            <span class="field-lead"><AppIcon name="mail" :size="14" />E-mail de contact</span>
            <input v-model="form.contact_email" type="email" autocomplete="email" placeholder="vous@exemple.com" />
          </label>
          <label class="field">
            <span class="field-lead"><AppIcon name="phone" :size="14" />Téléphone</span>
            <input v-model="form.phone" type="tel" autocomplete="tel" placeholder="+261 ..." />
          </label>
          <label class="field">
            <span class="field-lead"><AppIcon name="map-pin" :size="14" />Localisation</span>
            <input v-model="form.location" type="text" placeholder="Antananarivo, Madagascar" />
          </label>
          <label class="field">
            <span class="field-lead"><AppIcon name="link" :size="14" />Portfolio / site web (optionnel)</span>
            <input
              v-model="form.portfolio_url"
              type="text"
              inputmode="url"
              autocomplete="url"
              placeholder="https://mon-portfolio.com"
            />
          </label>
          <label class="field">
            <span class="field-lead"><AppIcon name="code" :size="14" />GitHub (optionnel)</span>
            <input
              v-model="form.github_url"
              type="text"
              inputmode="url"
              autocomplete="url"
              placeholder="https://github.com/..."
            />
          </label>
          <label class="field">
            <span class="field-lead"><AppIcon name="clock" :size="14" />Années d’expérience</span>
            <select v-model="form.years_range">
              <option value="">Non précisé</option>
              <option
                v-for="option in EXPERIENCE_RANGE_OPTIONS"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </label>
        </div>
        <label class="field field-full">
          <span class="field-lead"><AppIcon name="file-text" :size="14" />Résumé professionnel</span>
          <textarea v-model="form.summary" rows="5" placeholder="Quelques lignes sur votre profil, vos forces et ce que vous recherchez." />
        </label>
      </AppPanel>

      <div class="two-col">
        <AppPanel
          title="Objectif de recherche"
          description="Ce que JobRadar doit cibler pour vous."
          icon="target"
        >
          <div class="panel-stack">
            <div class="field">
              <label class="field-label" for="profile-target-roles">
                <AppIcon name="briefcase" :size="14" />
                Postes visés
              </label>
              <AppTagInput
                v-model="form.targetRoles"
                input-id="profile-target-roles"
                placeholder="Développeur web, intégrateur, support IT..."
              />
              <small>Entrée ou virgule pour ajouter un poste.</small>
            </div>

            <div class="field">
              <span class="field-label">
                <AppIcon name="file-text" :size="14" />
                Types de contrat
              </span>
              <div class="chips">
                <button
                  v-for="option in contractOptions"
                  :key="option"
                  type="button"
                  class="chip"
                  :class="{ active: form.contractTypes.includes(option) }"
                  :aria-pressed="form.contractTypes.includes(option)"
                  @click="toggleContractType(option)"
                >
                  {{ option }}
                </button>
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="profile-locations">
                <AppIcon name="map-pin" :size="14" />
                Zones recherchées
              </label>
              <AppTagInput
                v-model="form.locations"
                input-id="profile-locations"
                placeholder="Antananarivo, Remote, France..."
              />
              <small>Entrée ou virgule pour ajouter une zone.</small>
            </div>

            <div class="fields-grid compact">
              <label class="field">
                <span class="field-lead"><AppIcon name="globe" :size="14" />Télétravail</span>
                <select v-model="form.remote">
                  <option value="">Non précisé</option>
                  <option value="oui">Oui</option>
                  <option value="hybride">Hybride</option>
                  <option value="non">Non</option>
                  <option value="indifferent">Indifférent</option>
                </select>
              </label>
              <label class="field">
                <span class="field-lead"><AppIcon name="map-pin" :size="14" />Mobilité</span>
                <input v-model="form.mobility" type="text" placeholder="Antananarivo, national, international..." />
              </label>
            </div>

            <label class="field">
              <span class="field-lead"><AppIcon name="target" :size="14" />Objectifs</span>
              <textarea v-model="form.objectives" rows="4" placeholder="Type d’entreprise, secteur, évolution souhaitée..." />
            </label>
          </div>
        </AppPanel>

        <AppPanel
          title="Langues et préférences"
          description="Langues de travail et préférences de candidature."
          icon="globe"
        >
          <div class="panel-stack">
            <div class="field">
              <label class="field-label" for="profile-languages">
                <AppIcon name="globe" :size="14" />
                Langues
              </label>
              <AppTagInput
                v-model="form.languages"
                input-id="profile-languages"
                placeholder="Français, Anglais, Malagasy..."
              />
              <small>Entrée ou virgule pour ajouter une langue.</small>
            </div>

            <div class="fields-grid compact">
              <label class="field">
                <span class="field-lead"><AppIcon name="wallet" :size="14" />Salaire minimum</span>
                <input v-model="form.salary_min" type="number" min="0" step="1" placeholder="Optionnel" />
              </label>
              <label class="field">
                <span class="field-lead"><AppIcon name="wallet" :size="14" />Salaire maximum</span>
                <input v-model="form.salary_max" type="number" min="0" step="1" placeholder="Optionnel" />
              </label>
            </div>

            <label class="field">
              <span class="field-lead"><AppIcon name="file-text" :size="14" />Notes internes</span>
              <textarea v-model="form.notes" rows="4" placeholder="Contraintes, préférences, points à éviter..." />
            </label>
          </div>
        </AppPanel>
      </div>

      <AppPanel
        title="Compétences"
        description="Compétences utilisées pour évaluer la pertinence des offres."
        icon="sparkles"
      >
        <template #actions>
          <button class="btn-secondary" type="button" @click="addSkill">
            <AppIcon name="plus" :size="16" />
            Ajouter une compétence
          </button>
        </template>

        <div v-if="skills.length === 0" class="inline-empty">
          <p>Aucune compétence ajoutée. Ajoutez vos compétences clés pour améliorer le matching.</p>
        </div>

        <div v-else class="repeat-list">
          <div v-for="(skill, index) in skills" :key="index" class="repeat-card">
            <div class="repeat-card-head">
              <p class="repeat-card-title">Compétence {{ index + 1 }}</p>
              <button class="btn-ghost-danger" type="button" @click="removeSkill(index)">
                <AppIcon name="trash" :size="14" />
                Retirer
              </button>
            </div>
            <div class="fields-grid">
              <label class="field">
                <span>Nom</span>
                <input v-model="skill.skill_name" type="text" placeholder="Vue.js, SQL, support utilisateur..." />
              </label>
              <label class="field">
                <span>Niveau</span>
                <input v-model="skill.level" type="text" placeholder="Débutant, intermédiaire, avancé..." />
              </label>
              <label class="field">
                <span>Années</span>
                <input v-model="skill.years_experience" type="number" min="0" max="60" step="0.5" placeholder="2" />
              </label>
              <label class="field">
                <span>Catégorie</span>
                <input v-model="skill.category" type="text" placeholder="Frontend, backend, soft skill..." />
              </label>
            </div>
          </div>
        </div>
      </AppPanel>

      <AppPanel
        title="Expériences"
        description="Expériences professionnelles les plus pertinentes."
        icon="briefcase"
      >
        <template #actions>
          <button class="btn-secondary" type="button" @click="addExperience">
            <AppIcon name="plus" :size="16" />
            Ajouter une expérience
          </button>
        </template>

        <div v-if="experiences.length === 0" class="inline-empty">
          <p>Aucune expérience ajoutée. Ajoutez vos postes ou missions importantes.</p>
        </div>

        <div v-else class="repeat-list">
          <div v-for="(exp, index) in experiences" :key="index" class="repeat-card">
            <div class="repeat-card-head">
              <p class="repeat-card-title">Expérience {{ index + 1 }}</p>
              <button class="btn-ghost-danger" type="button" @click="removeExperience(index)">
                <AppIcon name="trash" :size="14" />
                Retirer
              </button>
            </div>

            <div class="fields-grid">
              <label class="field">
                <span>Employeur / client</span>
                <input v-model="exp.employer" type="text" placeholder="Nom de l’entreprise" />
              </label>
              <label class="field">
                <span>Poste / rôle</span>
                <input v-model="exp.role" type="text" placeholder="Développeur web, technicien..." />
              </label>
              <label class="field">
                <span>Date de début</span>
                <input v-model="exp.start_date" type="date" />
              </label>
              <label class="field">
                <span>Date de fin</span>
                <input v-model="exp.end_date" type="date" :disabled="exp.is_current" />
              </label>
            </div>

            <label class="checkbox-field">
              <input v-model="exp.is_current" type="checkbox" />
              <span>Poste actuel</span>
            </label>

            <label class="field">
              <span>Description</span>
              <textarea v-model="exp.description" rows="4" placeholder="Missions, résultats, contexte..." />
            </label>

            <div class="field">
              <label class="field-label" :for="`exp-skills-${index}`">Compétences utilisées</label>
              <AppTagInput
                v-model="exp.skills"
                :input-id="`exp-skills-${index}`"
                placeholder="Vue, API REST, relation client..."
              />
              <small>Entrée ou virgule pour ajouter une compétence.</small>
            </div>
          </div>
        </div>
      </AppPanel>

      <AppPanel
        title="Formation"
        description="Diplômes, certifications et parcours de formation."
        icon="graduation"
      >
        <template #actions>
          <button class="btn-secondary" type="button" @click="addEducation">
            <AppIcon name="plus" :size="16" />
            Ajouter une formation
          </button>
        </template>

        <div v-if="education.length === 0" class="inline-empty">
          <p>Aucune formation ajoutée. Ajoutez vos diplômes ou parcours de formation.</p>
        </div>

        <div v-else class="repeat-list">
          <div v-for="(edu, index) in education" :key="index" class="repeat-card">
            <div class="repeat-card-head">
              <p class="repeat-card-title">Formation {{ index + 1 }}</p>
              <button class="btn-ghost-danger" type="button" @click="removeEducation(index)">
                <AppIcon name="trash" :size="14" />
                Retirer
              </button>
            </div>

            <div class="fields-grid">
              <label class="field">
                <span>Établissement</span>
                <input v-model="edu.institution" type="text" placeholder="Université, école, organisme..." />
              </label>
              <label class="field">
                <span>Diplôme ou formation</span>
                <input v-model="edu.degree" type="text" placeholder="Licence, master, certification..." />
              </label>
              <label class="field">
                <span>Domaine ou spécialité</span>
                <input v-model="edu.field_of_study" type="text" placeholder="Informatique, gestion de projet..." />
              </label>
              <label class="field">
                <span>Date de début</span>
                <input v-model="edu.start_date" type="date" />
              </label>
              <label class="field">
                <span>Date de fin</span>
                <input v-model="edu.end_date" type="date" :disabled="edu.is_current" />
              </label>
            </div>

            <label class="checkbox-field">
              <input v-model="edu.is_current" type="checkbox" />
              <span>Formation en cours</span>
            </label>

            <label class="field">
              <span>Description</span>
              <textarea v-model="edu.description" rows="3" placeholder="Mention, compétences acquises, travaux notables..." />
            </label>
          </div>
        </div>
      </AppPanel>

      <AppPanel
        title="Projets"
        description="Réalisations personnelles ou professionnelles à valoriser."
        icon="folder"
      >
        <template #actions>
          <button class="btn-secondary" type="button" @click="addProject">
            <AppIcon name="plus" :size="16" />
            Ajouter un projet
          </button>
        </template>

        <div v-if="projects.length === 0" class="inline-empty">
          <p>Aucun projet ajouté. Ajoutez vos réalisations marquantes.</p>
        </div>

        <div v-else class="repeat-list">
          <div v-for="(project, index) in projects" :key="index" class="repeat-card">
            <div class="repeat-card-head">
              <p class="repeat-card-title">Projet {{ index + 1 }}</p>
              <button class="btn-ghost-danger" type="button" @click="removeProject(index)">
                <AppIcon name="trash" :size="14" />
                Retirer
              </button>
            </div>

            <div class="fields-grid">
              <label class="field">
                <span>Nom du projet</span>
                <input v-model="project.name" type="text" placeholder="JobRadar AI, refonte d’un site..." />
              </label>
              <label class="field">
                <span>Rôle</span>
                <input v-model="project.role" type="text" placeholder="Développeuse full-stack, chef de projet..." />
              </label>
              <label class="field">
                <span>Lien</span>
                <input v-model="project.url" type="text" inputmode="url" placeholder="https://..." />
              </label>
              <label class="field">
                <span>Date de début</span>
                <input v-model="project.start_date" type="date" />
              </label>
              <label class="field">
                <span>Date de fin</span>
                <input v-model="project.end_date" type="date" :disabled="project.is_current" />
              </label>
            </div>

            <label class="checkbox-field">
              <input v-model="project.is_current" type="checkbox" />
              <span>Projet en cours</span>
            </label>

            <label class="field">
              <span>Description</span>
              <textarea v-model="project.description" rows="3" placeholder="Objectif, réalisations, résultats..." />
            </label>

            <div class="field">
              <label class="field-label" :for="`project-technologies-${index}`">Technologies</label>
              <AppTagInput
                v-model="project.technologies"
                :input-id="`project-technologies-${index}`"
                placeholder="Nuxt, TypeScript, PostgreSQL..."
              />
              <small>Entrée ou virgule pour ajouter une technologie.</small>
            </div>
          </div>
        </div>
      </AppPanel>

      <div class="form-footer">
        <p class="form-footer-note">Les modifications sont enregistrées dans votre espace Supabase.</p>
        <button class="btn-primary" type="submit" :disabled="saving">
          <AppIcon name="save" :size="16" />
          {{ saving ? 'Enregistrement...' : 'Enregistrer le profil' }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.profile-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.fields-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 16px;
}
.fields-grid.compact {
  margin-top: 2px;
}
.panel-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.panel-stack .fields-grid.compact {
  margin-top: 0;
}
.repeat-card > .field + .field {
  margin-top: 14px;
}
.two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  align-items: start;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}
.field > span,
.field-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--jr-deep);
  font-size: 12.5px;
  font-weight: 600;
}
.field > span svg,
.field-label svg {
  flex-shrink: 0;
  color: var(--jr-anthracite);
}
.field input,
.field select,
.field textarea {
  width: 100%;
  min-width: 0;
  min-height: 42px;
  padding: 10px 12px;
  border: 1px solid #d2d5d9;
  border-radius: 9px;
  background: var(--jr-white);
  color: var(--jr-deep);
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}
.field textarea {
  min-height: 112px;
  resize: vertical;
}
.field input::placeholder,
.field textarea::placeholder {
  color: #8a8f95;
}
.field input:focus,
.field select:focus,
.field textarea:focus {
  outline: none;
  border-color: var(--jr-deep);
  box-shadow: 0 0 0 3px rgba(17, 19, 21, 0.08);
}
.field input:disabled {
  background: var(--jr-mist);
  color: var(--jr-text-secondary);
  cursor: not-allowed;
}
.field small {
  color: var(--jr-text-secondary);
  font-size: 11.5px;
  line-height: 1.5;
}
.field-full {
  margin-top: 16px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip {
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  background: var(--jr-white);
  color: var(--jr-anthracite);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.chip:hover {
  background: var(--jr-mist);
  border-color: var(--jr-muted);
}
.chip.active {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
  font-weight: 600;
}
.chip:focus-visible,
.btn-primary:focus-visible,
.btn-secondary:focus-visible,
.btn-ghost-danger:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
.repeat-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.repeat-card {
  padding: 18px;
  border: 1px solid var(--jr-line);
  border-radius: 10px;
  background: #fbfbfc;
}
.repeat-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}
.repeat-card-title {
  margin: 0;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 700;
}
.checkbox-field {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin: 14px 0;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 500;
}
.checkbox-field input {
  width: 16px;
  height: 16px;
  accent-color: #111315;
}
.inline-empty {
  padding: 16px 0 2px;
  color: var(--jr-anthracite);
  font-size: 13px;
  line-height: 1.7;
}
.inline-empty p {
  margin: 0;
}
.btn-primary,
.btn-secondary,
.btn-ghost-danger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 9px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.btn-ghost-danger {
  gap: 6px;
}
.btn-primary {
  border: 1px solid var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
  box-shadow: 0 8px 18px -12px rgba(17, 19, 21, 0.7);
}
.btn-primary:hover:not(:disabled) {
  background: var(--jr-graphite);
  border-color: var(--jr-graphite);
}
.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.65;
  cursor: default;
}
.btn-secondary {
  border: 1px solid #d2d5d9;
  background: var(--jr-white);
  color: var(--jr-deep);
}
.btn-secondary:hover:not(:disabled) {
  background: var(--jr-mist);
  border-color: var(--jr-muted);
}
.btn-ghost-danger {
  min-height: 32px;
  padding: 0 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--jr-anthracite);
}
.btn-ghost-danger:hover {
  border-color: #e8caca;
  background: #fff8f8;
  color: #7f2f2f;
}
.form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 0 4px;
  border-top: 1px solid var(--jr-line);
}
.form-footer-note {
  margin: 0;
  color: var(--jr-text-secondary);
  font-size: 12.5px;
}
.save-feedback {
  scroll-margin-top: 24px;
}
.error-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 16px 18px;
  border: 1px solid #e4c9c9;
  border-left: 3px solid #8f2d2d;
  border-radius: var(--jr-radius);
  background: #fffafa;
}
.error-panel-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}
.error-panel-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 9px;
  background: #f7e3e3;
  color: #8f2d2d;
}
.error-panel-copy {
  min-width: 0;
}
.error-panel-title {
  margin: 0;
  color: #571a1a;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.error-panel-message {
  margin: 4px 0 0;
  color: #743030;
  font-size: 13px;
  line-height: 1.6;
}
.error-panel .btn-secondary {
  flex-shrink: 0;
  border-color: #d8b3b3;
  background: var(--jr-white);
  color: #571a1a;
}
.error-panel .btn-secondary:hover:not(:disabled) {
  border-color: #8f2d2d;
  background: #fff2f2;
}
.success-panel {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 18px;
  border: 1px solid #c5ddcf;
  border-left: 3px solid #275e43;
  border-radius: var(--jr-radius);
  background: #f6fbf8;
}
.success-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 9px;
  background: #e2f1e8;
  color: #275e43;
}
.success-title {
  margin: 0;
  color: #1f4a35;
  font-size: 14px;
  font-weight: 700;
}
.success-message {
  margin: 3px 0 0;
  color: #3b624e;
  font-size: 12.5px;
  line-height: 1.5;
}
.loading-state {
  padding: 28px 24px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
}
.loading-title {
  margin: 0;
  color: var(--jr-deep);
  font-size: 15px;
  font-weight: 700;
}
.loading-text {
  margin: 6px 0 0;
  color: var(--jr-text-secondary);
  font-size: 13px;
}
@media (max-width: 960px) {
  .two-col {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 720px) {
  .fields-grid {
    grid-template-columns: 1fr;
  }
  .error-panel {
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
  }
  .error-panel .btn-secondary {
    width: 100%;
  }
  .form-footer {
    flex-direction: column;
    align-items: stretch;
  }
  .form-footer .btn-primary {
    width: 100%;
  }
  .repeat-card-head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
