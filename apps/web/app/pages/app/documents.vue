<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/api-error'

definePageMeta({ layout: 'app' })
useHead({ title: 'Documents · JobRadar AI' })

type ApiDocument = {
  id: string
  type: string
  source: string
  label: string
  fileName: string
  sizeBytes: number
  version: number
  parentDocumentId: string | null
  isPrimary: boolean
  status: string
  createdAt: string | null
  updatedAt: string | null
}

type DocumentsResponse = {
  documents: ApiDocument[]
}

type DocumentResponse = {
  document: ApiDocument
}

const MAX_FILE_BYTES = 10 * 1024 * 1024
const BUCKET = 'jobradar-documents'

const { user } = useAuth()

const documents = ref<ApiDocument[]>([])
const loading = ref(true)
const loadError = ref('')

const fileInput = ref<HTMLInputElement | null>(null)
const uploadFeedback = ref<HTMLElement | null>(null)
const selectedFile = ref<File | null>(null)
const uploadLabel = ref('')
const makePrimary = ref(false)
const isDragging = ref(false)
const uploading = ref(false)
const uploadError = ref('')
const uploadSuccess = ref('')

const actionError = ref('')
const actionSuccess = ref('')
const busyKey = ref<string | null>(null)
const renamingId = ref<string | null>(null)
const renameLabel = ref('')
const deleteConfirmId = ref<string | null>(null)

const cvDocuments = computed(() =>
  documents.value.filter((doc) => doc.type === 'cv_original' || doc.type === 'cv_adapted'),
)
const isFirstCv = computed(() => cvDocuments.value.length === 0)

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 o'
  if (bytes < 1024) return `${bytes} o`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} Ko`
  return `${(kb / 1024).toFixed(1)} Mo`
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

async function loadDocuments(silent = false) {
  if (!silent) loading.value = true
  loadError.value = ''
  try {
    const data = await $fetch<DocumentsResponse>('/api/documents')
    documents.value = data.documents || []
  } catch (err: unknown) {
    const message = getApiErrorMessage(err, 'Impossible de charger vos documents.')
    if (silent) actionError.value = message
    else loadError.value = message
  } finally {
    if (!silent) loading.value = false
  }
}

function triggerFilePicker() {
  if (uploading.value) return
  fileInput.value?.click()
}

function acceptFile(file: File | null) {
  uploadError.value = ''
  uploadSuccess.value = ''
  if (!file) return

  const looksLikePdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!looksLikePdf) {
    selectedFile.value = null
    uploadError.value = 'Le fichier doit être un PDF.'
    return
  }
  if (file.size <= 0) {
    selectedFile.value = null
    uploadError.value = 'Le fichier sélectionné est vide.'
    return
  }
  if (file.size > MAX_FILE_BYTES) {
    selectedFile.value = null
    uploadError.value = 'Le fichier dépasse la taille maximale autorisée de 10 Mo.'
    return
  }

  selectedFile.value = file
  uploadLabel.value = file.name.replace(/\.pdf$/i, '').trim().slice(0, 120) || 'CV'
  makePrimary.value = isFirstCv.value
}

function onFileInputChange(event: Event) {
  const input = event.target as HTMLInputElement
  acceptFile(input.files?.[0] || null)
  input.value = ''
}

function onDragOver() {
  if (!uploading.value) isDragging.value = true
}

function onDragLeave() {
  isDragging.value = false
}

function onDrop(event: DragEvent) {
  isDragging.value = false
  if (uploading.value) return
  acceptFile(event.dataTransfer?.files?.[0] || null)
}

function onUploadZoneKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    triggerFilePicker()
  }
}

function onPrimaryChange(event: Event) {
  makePrimary.value = (event.target as HTMLInputElement).checked
}

function resetSelection() {
  if (uploading.value) return
  selectedFile.value = null
  uploadLabel.value = ''
  makePrimary.value = false
  uploadError.value = ''
}

function errorStatus(err: unknown): number {
  if (!err || typeof err !== 'object') return 0
  const status = (err as { statusCode?: unknown; status?: unknown }).statusCode ??
    (err as { status?: unknown }).status
  return typeof status === 'number' ? status : 0
}

async function uploadDocument() {
  if (!selectedFile.value || uploading.value) return
  uploadError.value = ''
  uploadSuccess.value = ''

  const label = uploadLabel.value.trim()
  if (!label) {
    uploadError.value = 'Le libellé du CV est obligatoire.'
    return
  }
  if (label.length > 120) {
    uploadError.value = 'Le libellé ne doit pas dépasser 120 caractères.'
    return
  }
  if (!user.value) {
    uploadError.value = 'Authentification requise.'
    return
  }

  const file = selectedFile.value
  const documentId = crypto.randomUUID()
  const storagePath = `${user.value.id}/cv/original/${documentId}.pdf`
  const client = useSupabase()
  let uploaded = false

  uploading.value = true
  try {
    const { error: storageError } = await client.storage
      .from(BUCKET)
      .upload(storagePath, file, { contentType: 'application/pdf', upsert: false })

    if (storageError) {
      console.error(`[documents] Upload storage impossible: ${storageError.message || 'erreur storage'}`)
      uploadError.value =
        'L’envoi du fichier a échoué. Vérifiez le format PDF et la taille (10 Mo maximum), puis réessayez.'
      return
    }
    uploaded = true

    await $fetch<DocumentResponse>('/api/documents', {
      method: 'POST',
      body: {
        storagePath,
        fileName: file.name,
        label,
        isPrimary: makePrimary.value || isFirstCv.value,
      },
    })

    selectedFile.value = null
    uploadLabel.value = ''
    makePrimary.value = false
    uploadSuccess.value = `« ${label} » a été importé.`
    await loadDocuments(true)
    await nextTick()
    uploadFeedback.value?.scrollIntoView({ block: 'nearest' })
  } catch (err: unknown) {
    const status = errorStatus(err)
    if (uploaded && [400, 413].includes(status)) {
      const { error: cleanupError } = await client.storage.from(BUCKET).remove([storagePath])
      if (cleanupError) {
        console.error(`[documents] Nettoyage impossible: ${cleanupError.message || 'erreur storage'}`)
      }
    }
    uploadError.value = getApiErrorMessage(err, 'Impossible d’importer ce CV.')
    await nextTick()
    uploadFeedback.value?.scrollIntoView({ block: 'nearest' })
  } finally {
    uploading.value = false
  }
}

function clearActionFeedback() {
  actionError.value = ''
  actionSuccess.value = ''
}

async function openDocument(doc: ApiDocument, download = false) {
  const key = `${download ? 'download' : 'preview'}:${doc.id}`
  if (busyKey.value) return
  clearActionFeedback()
  busyKey.value = key

  let previewWindow: Window | null = null
  if (!download && typeof window !== 'undefined') {
    previewWindow = window.open('', '_blank')
  }

  try {
    const query = download ? '?download=1' : ''
    const data = await $fetch<{ url: string }>(`/api/documents/${doc.id}/url${query}`)

    if (typeof window === 'undefined') return

    if (download) {
      const link = document.createElement('a')
      link.href = data.url
      link.download = doc.fileName
      link.rel = 'noopener'
      document.body.appendChild(link)
      link.click()
      link.remove()
      return
    }

    if (previewWindow) {
      previewWindow.location.href = data.url
      previewWindow = null
    } else {
      const link = document.createElement('a')
      link.href = data.url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      document.body.appendChild(link)
      link.click()
      link.remove()
    }
  } catch (err: unknown) {
    previewWindow?.close()
    actionError.value = getApiErrorMessage(err, 'Impossible d’ouvrir ce document.')
  } finally {
    busyKey.value = null
  }
}

function startRename(doc: ApiDocument) {
  clearActionFeedback()
  deleteConfirmId.value = null
  renamingId.value = doc.id
  renameLabel.value = doc.label
}

function cancelRename() {
  renamingId.value = null
  renameLabel.value = ''
}

async function saveRename(doc: ApiDocument) {
  const key = `rename:${doc.id}`
  if (busyKey.value) return
  clearActionFeedback()

  const label = renameLabel.value.trim()
  if (!label) {
    actionError.value = 'Le libellé du document est obligatoire.'
    return
  }
  if (label.length > 120) {
    actionError.value = 'Le libellé ne doit pas dépasser 120 caractères.'
    return
  }

  busyKey.value = key
  try {
    await $fetch<DocumentResponse>(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      body: { label },
    })
    renamingId.value = null
    renameLabel.value = ''
    actionSuccess.value = 'Le document a été renommé.'
    await loadDocuments(true)
  } catch (err: unknown) {
    actionError.value = getApiErrorMessage(err, 'Impossible de renommer ce document.')
  } finally {
    busyKey.value = null
  }
}

async function setPrimary(doc: ApiDocument) {
  const key = `primary:${doc.id}`
  if (busyKey.value) return
  clearActionFeedback()
  deleteConfirmId.value = null
  busyKey.value = key
  try {
    await $fetch<DocumentResponse>(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      body: { isPrimary: true },
    })
    actionSuccess.value = `« ${doc.label} » est maintenant le CV principal.`
    await loadDocuments(true)
  } catch (err: unknown) {
    actionError.value = getApiErrorMessage(err, 'Impossible de définir ce CV comme principal.')
  } finally {
    busyKey.value = null
  }
}

function askDelete(doc: ApiDocument) {
  clearActionFeedback()
  renamingId.value = null
  deleteConfirmId.value = doc.id
}

function cancelDelete() {
  deleteConfirmId.value = null
}

async function deleteDocument(doc: ApiDocument) {
  const key = `delete:${doc.id}`
  if (busyKey.value) return
  clearActionFeedback()
  busyKey.value = key
  try {
    await $fetch<{ deleted: boolean }>(`/api/documents/${doc.id}`, { method: 'DELETE' })
    deleteConfirmId.value = null
    actionSuccess.value = `« ${doc.label} » a été supprimé.`
    await loadDocuments(true)
  } catch (err: unknown) {
    actionError.value = getApiErrorMessage(err, 'Impossible de supprimer ce document.')
  } finally {
    busyKey.value = null
  }
}

function isBusy(doc: ApiDocument, action: string): boolean {
  return busyKey.value === `${action}:${doc.id}`
}

onMounted(() => {
  void loadDocuments()
})
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Documents"
      title="CV et lettres"
      description="Centralisez votre CV principal et vos variantes ciblées. Les fichiers sont conservés dans votre espace privé."
    >
      <template #actions>
        <button class="btn-primary" type="button" :disabled="loading || uploading" @click="triggerFilePicker">
          <AppIcon name="upload" :size="16" />
          Ajouter un CV
        </button>
      </template>
    </AppPageHeader>

    <section v-if="loadError" class="error-panel" role="alert" aria-live="assertive">
      <div class="feedback-head">
        <span class="error-panel-icon" aria-hidden="true">
          <AppIcon name="file-text" :size="20" />
        </span>
        <div class="feedback-copy">
          <p class="error-panel-title">Impossible de charger les documents</p>
          <p class="error-panel-message">{{ loadError }}</p>
        </div>
      </div>
      <button class="btn-secondary" type="button" @click="loadDocuments()">
        <AppIcon name="refresh" :size="16" />
        Réessayer
      </button>
    </section>

    <div v-else-if="loading" class="loading-state" aria-busy="true">
      <p class="loading-title">Chargement des documents...</p>
      <p class="loading-text">Récupération de vos CV et de leurs métadonnées.</p>
    </div>

    <div v-else class="documents-page">
      <AppPanel
        title="Ajouter un CV"
        description="Importez un PDF comme CV principal ou comme variante nommée."
        icon="upload"
      >
        <div class="upload-block">
          <input
            ref="fileInput"
            class="file-input"
            type="file"
            accept="application/pdf,.pdf"
            :disabled="uploading"
            @change="onFileInputChange"
          />
          <div
            class="upload-zone"
            :class="{ dragging: isDragging, disabled: uploading, selected: selectedFile }"
            role="button"
            tabindex="0"
            :aria-disabled="uploading"
            aria-label="Choisir un CV PDF à importer"
            @click="triggerFilePicker"
            @keydown="onUploadZoneKeydown"
            @dragenter.prevent="onDragOver"
            @dragover.prevent="onDragOver"
            @dragleave.prevent="onDragLeave"
            @drop.prevent="onDrop"
          >
            <span class="upload-icon" aria-hidden="true">
              <AppIcon :name="selectedFile ? 'file-text' : 'upload'" :size="22" />
            </span>
            <p class="upload-title">
              {{ selectedFile ? selectedFile.name : 'Glissez-déposez un CV PDF ici' }}
            </p>
            <p class="upload-hint">
              {{
                selectedFile
                  ? `${formatFileSize(selectedFile.size)} · Cliquez pour choisir un autre fichier`
                  : 'PDF uniquement · 10 Mo maximum'
              }}
            </p>
          </div>

          <div v-if="selectedFile" class="upload-form">
            <label class="field">
              <span class="field-lead"><AppIcon name="file-text" :size="14" />Libellé du CV</span>
              <input
                v-model="uploadLabel"
                type="text"
                maxlength="120"
                placeholder="Ex. CV développeur web, CV support IT..."
                :disabled="uploading"
              />
            </label>

            <label class="checkbox-field">
              <input
                type="checkbox"
                :checked="makePrimary || isFirstCv"
                :disabled="isFirstCv || uploading"
                @change="onPrimaryChange"
              />
              <span>{{ isFirstCv ? 'Ce CV sera le CV principal' : 'Définir comme CV principal' }}</span>
            </label>

            <div class="upload-actions">
              <button class="btn-primary" type="button" :disabled="uploading" @click="uploadDocument">
                <AppIcon name="upload" :size="16" />
                {{ uploading ? 'Envoi en cours...' : 'Importer le CV' }}
              </button>
              <button class="btn-secondary" type="button" :disabled="uploading" @click="resetSelection">
                Annuler
              </button>
            </div>
          </div>

          <div ref="uploadFeedback" class="feedback-slot">
            <section v-if="uploadError" class="error-panel" role="alert" aria-live="assertive">
              <div class="feedback-head">
                <span class="error-panel-icon" aria-hidden="true">
                  <AppIcon name="file-text" :size="20" />
                </span>
                <div class="feedback-copy">
                  <p class="error-panel-title">Import impossible</p>
                  <p class="error-panel-message">{{ uploadError }}</p>
                </div>
              </div>
            </section>

            <section v-else-if="uploadSuccess" class="success-panel" role="status" aria-live="polite">
              <span class="success-icon" aria-hidden="true">
                <AppIcon name="star" :size="18" />
              </span>
              <div>
                <p class="success-title">CV importé</p>
                <p class="success-message">{{ uploadSuccess }}</p>
              </div>
            </section>
          </div>
        </div>
      </AppPanel>

      <AppPanel
        title="Mes CV"
        :description="
          cvDocuments.length
            ? `${cvDocuments.length} document${cvDocuments.length > 1 ? 's' : ''} enregistré${cvDocuments.length > 1 ? 's' : ''}. Le CV principal sert de référence.`
            : 'Votre CV principal et vos variantes apparaîtront ici.'
        "
        icon="folder"
      >
        <div v-if="actionError || actionSuccess" class="feedback-slot" aria-live="polite">
          <section v-if="actionError" class="error-panel" role="alert" aria-live="assertive">
            <div class="feedback-head">
              <span class="error-panel-icon" aria-hidden="true">
                <AppIcon name="file-text" :size="20" />
              </span>
              <div class="feedback-copy">
                <p class="error-panel-title">Action impossible</p>
                <p class="error-panel-message">{{ actionError }}</p>
              </div>
            </div>
          </section>
          <section v-else class="success-panel" role="status" aria-live="polite">
            <span class="success-icon" aria-hidden="true">
              <AppIcon name="star" :size="18" />
            </span>
            <div>
              <p class="success-title">Document mis à jour</p>
              <p class="success-message">{{ actionSuccess }}</p>
            </div>
          </section>
        </div>

        <AppEmptyState
          v-if="cvDocuments.length === 0"
          title="Aucun CV importé"
          description="Ajoutez votre CV principal ou une variante ciblée avec le formulaire ci-dessus. Seuls les PDF de 10 Mo maximum sont acceptés."
        />

        <div v-else class="doc-list">
          <article
            v-for="doc in cvDocuments"
            :key="doc.id"
            class="doc-card"
            :class="{ 'is-primary': doc.isPrimary }"
          >
            <div class="doc-main">
              <span class="doc-icon" aria-hidden="true">
                <AppIcon name="file-text" :size="20" />
              </span>
              <div class="doc-info">
                <template v-if="renamingId === doc.id">
                  <label class="rename-field">
                    <span class="sr-only">Nouveau libellé de {{ doc.label }}</span>
                    <input
                      v-model="renameLabel"
                      type="text"
                      maxlength="120"
                      :disabled="isBusy(doc, 'rename')"
                      @keydown.enter.prevent="saveRename(doc)"
                      @keydown.esc.prevent="cancelRename"
                    />
                  </label>
                </template>
                <template v-else>
                  <div class="doc-title-row">
                    <h3>{{ doc.label }}</h3>
                    <span v-if="doc.isPrimary" class="primary-badge">
                      <AppIcon name="star" :size="12" />
                      CV principal
                    </span>
                    <span v-else class="variant-badge">Variante</span>
                  </div>
                </template>
                <p class="doc-meta">
                  {{ doc.fileName }} · {{ formatFileSize(doc.sizeBytes) }} · Ajouté le
                  {{ formatDate(doc.createdAt) }}
                </p>
              </div>
            </div>

            <div class="doc-actions">
              <template v-if="renamingId === doc.id">
                <button
                  class="btn-primary btn-small"
                  type="button"
                  :disabled="isBusy(doc, 'rename')"
                  @click="saveRename(doc)"
                >
                  <AppIcon name="save" :size="15" />
                  {{ isBusy(doc, 'rename') ? 'Enregistrement...' : 'Enregistrer' }}
                </button>
                <button
                  class="btn-secondary btn-small"
                  type="button"
                  :disabled="isBusy(doc, 'rename')"
                  @click="cancelRename"
                >
                  Annuler
                </button>
              </template>

              <template v-else-if="deleteConfirmId === doc.id">
                <span class="confirm-text">Supprimer ce CV ?</span>
                <button
                  class="btn-danger btn-small"
                  type="button"
                  :disabled="isBusy(doc, 'delete')"
                  @click="deleteDocument(doc)"
                >
                  <AppIcon name="trash" :size="14" />
                  {{ isBusy(doc, 'delete') ? 'Suppression...' : 'Confirmer' }}
                </button>
                <button
                  class="btn-secondary btn-small"
                  type="button"
                  :disabled="isBusy(doc, 'delete')"
                  @click="cancelDelete"
                >
                  Annuler
                </button>
              </template>

              <template v-else>
                <button
                  class="btn-secondary btn-small"
                  type="button"
                  :disabled="Boolean(busyKey)"
                  @click="openDocument(doc)"
                >
                  <AppIcon name="eye" :size="15" />
                  {{ isBusy(doc, 'preview') ? 'Ouverture...' : 'Aperçu' }}
                </button>
                <button
                  class="btn-secondary btn-small"
                  type="button"
                  :disabled="Boolean(busyKey)"
                  @click="openDocument(doc, true)"
                >
                  <AppIcon name="download" :size="15" />
                  {{ isBusy(doc, 'download') ? 'Préparation...' : 'Télécharger' }}
                </button>
                <button
                  class="btn-secondary btn-small"
                  type="button"
                  :disabled="Boolean(busyKey)"
                  @click="startRename(doc)"
                >
                  <AppIcon name="pencil" :size="15" />
                  Renommer
                </button>
                <button
                  v-if="!doc.isPrimary"
                  class="btn-secondary btn-small"
                  type="button"
                  :disabled="Boolean(busyKey)"
                  @click="setPrimary(doc)"
                >
                  <AppIcon name="star" :size="15" />
                  {{ isBusy(doc, 'primary') ? 'Mise à jour...' : 'Définir principal' }}
                </button>
                <button
                  class="btn-ghost-danger btn-small"
                  type="button"
                  :disabled="Boolean(busyKey)"
                  @click="askDelete(doc)"
                >
                  <AppIcon name="trash" :size="14" />
                  Supprimer
                </button>
              </template>
            </div>
          </article>
        </div>
      </AppPanel>

      <section class="doc-grid" aria-label="Organisation des documents">
        <article class="info-card">
          <span class="info-icon" aria-hidden="true"><AppIcon name="star" :size="20" /></span>
          <div>
            <h2>CV principal</h2>
            <p>Un seul CV de référence actif. Il sert de base pour l’analyse et les futures variantes.</p>
          </div>
        </article>
        <article class="info-card">
          <span class="info-icon" aria-hidden="true"><AppIcon name="file-text" :size="20" /></span>
          <div>
            <h2>Variantes ciblées</h2>
            <p>Importez plusieurs CV nommés selon vos objectifs : développement web, support IT, etc.</p>
          </div>
        </article>
        <article class="info-card">
          <span class="info-icon" aria-hidden="true"><AppIcon name="folder" :size="20" /></span>
          <div>
            <h2>Lettres de motivation</h2>
            <p>Les modèles de lettres pourront être ajoutés plus tard pour calibrer les rédactions.</p>
          </div>
        </article>
      </section>
    </div>
  </div>
</template>

<style scoped>
.documents-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.file-input {
  display: none;
}
.upload-block {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.upload-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 30px 20px;
  border: 1px dashed #cfd3d8;
  border-radius: var(--jr-radius);
  background: linear-gradient(180deg, var(--jr-white) 0%, #fbfbfc 100%);
  text-align: center;
  cursor: pointer;
  transition: border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease;
}
.upload-zone > * {
  pointer-events: none;
}
.upload-zone:hover,
.upload-zone.dragging {
  border-color: var(--jr-deep);
  background: var(--jr-mist);
}
.upload-zone.dragging {
  box-shadow: 0 0 0 3px rgba(17, 19, 21, 0.08);
}
.upload-zone:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
.upload-zone.selected {
  border-style: solid;
  border-color: var(--jr-muted);
}
.upload-zone.disabled {
  opacity: 0.65;
  cursor: default;
}
.upload-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  margin-bottom: 6px;
  border: 1px solid var(--jr-deep);
  border-radius: 50%;
  background: var(--jr-deep);
  color: var(--jr-white);
}
.upload-title {
  margin: 0;
  color: var(--jr-deep);
  font-size: 14px;
  font-weight: 700;
  word-break: break-word;
}
.upload-hint {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
}
.upload-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px;
  border: 1px solid var(--jr-line);
  border-radius: 10px;
  background: #fbfbfc;
}
.upload-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}
.field > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--jr-deep);
  font-size: 12.5px;
  font-weight: 600;
}
.field > span svg {
  flex-shrink: 0;
  color: var(--jr-anthracite);
}
.field input,
.rename-field input {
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
.field input:focus,
.rename-field input:focus {
  outline: none;
  border-color: var(--jr-deep);
  box-shadow: 0 0 0 3px rgba(17, 19, 21, 0.08);
}
.field input:disabled,
.rename-field input:disabled {
  background: var(--jr-mist);
  color: var(--jr-text-secondary);
  cursor: not-allowed;
}
.checkbox-field {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 500;
}
.checkbox-field input {
  width: 16px;
  height: 16px;
  accent-color: #111315;
}
.feedback-slot:empty {
  display: none;
}
.feedback-slot {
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
.feedback-head {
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
.feedback-copy {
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
.doc-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.doc-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 17px 18px;
  border: 1px solid var(--jr-line);
  border-radius: 10px;
  background: #fbfbfc;
}
.doc-card.is-primary {
  border-color: var(--jr-muted);
  background: linear-gradient(180deg, var(--jr-white) 0%, #f8f9fa 100%);
}
.doc-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}
.doc-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border: 1px solid var(--jr-line);
  border-radius: 9px;
  background: var(--jr-mist);
  color: var(--jr-deep);
}
.doc-card.is-primary .doc-icon {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
}
.doc-info {
  min-width: 0;
  flex: 1;
}
.doc-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.doc-title-row h3 {
  margin: 0;
  color: var(--jr-deep);
  font-size: 14px;
  font-weight: 700;
  word-break: break-word;
}
.primary-badge,
.variant-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}
.primary-badge {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
}
.variant-badge {
  background: var(--jr-mist);
  color: var(--jr-anthracite);
}
.doc-meta {
  margin: 5px 0 0;
  color: var(--jr-text-secondary);
  font-size: 12px;
  line-height: 1.5;
  word-break: break-word;
}
.doc-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-top: 2px;
}
.rename-field {
  display: block;
  max-width: 480px;
}
.confirm-text {
  color: #571a1a;
  font-size: 12.5px;
  font-weight: 600;
}
.btn-primary,
.btn-secondary,
.btn-danger,
.btn-ghost-danger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 9px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.btn-small {
  min-height: 34px;
  padding: 0 11px;
  font-size: 12.5px;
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
.btn-secondary {
  border: 1px solid #d2d5d9;
  background: var(--jr-white);
  color: var(--jr-deep);
}
.btn-secondary:hover:not(:disabled) {
  background: var(--jr-mist);
  border-color: var(--jr-muted);
}
.btn-danger {
  border: 1px solid #8f2d2d;
  background: #8f2d2d;
  color: var(--jr-white);
}
.btn-danger:hover:not(:disabled) {
  background: #742323;
  border-color: #742323;
}
.btn-ghost-danger {
  border: 1px solid transparent;
  background: transparent;
  color: var(--jr-anthracite);
}
.btn-ghost-danger:hover:not(:disabled) {
  border-color: #e8caca;
  background: #fff8f8;
  color: #7f2f2f;
}
.btn-primary:disabled,
.btn-secondary:disabled,
.btn-danger:disabled,
.btn-ghost-danger:disabled {
  opacity: 0.65;
  cursor: default;
}
.btn-primary:focus-visible,
.btn-secondary:focus-visible,
.btn-danger:focus-visible,
.btn-ghost-danger:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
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
.doc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 14px;
}
.info-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 18px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.03), 0 16px 34px -32px rgba(17, 19, 21, 0.4);
}
.info-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border: 1px solid var(--jr-line);
  border-radius: 9px;
  background: var(--jr-mist);
  color: var(--jr-deep);
}
.info-card h2 {
  margin: 0;
  color: var(--jr-deep);
  font-size: 13.5px;
  font-weight: 700;
}
.info-card p {
  margin: 5px 0 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  line-height: 1.6;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@media (max-width: 720px) {
  .error-panel {
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
  }
  .error-panel .btn-secondary {
    width: 100%;
  }
  .upload-actions {
    flex-direction: column;
  }
  .upload-actions .btn-primary,
  .upload-actions .btn-secondary {
    width: 100%;
  }
  .doc-actions {
    align-items: stretch;
  }
  .doc-actions .btn-primary,
  .doc-actions .btn-secondary,
  .doc-actions .btn-danger,
  .doc-actions .btn-ghost-danger {
    flex: 1 1 auto;
  }
  .confirm-text {
    flex-basis: 100%;
  }
}
</style>
