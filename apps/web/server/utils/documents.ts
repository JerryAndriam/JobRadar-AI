export const DOCUMENTS_BUCKET = 'jobradar-documents'
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024
export const MAX_DOCUMENT_LABEL_LENGTH = 120
export const MAX_DOCUMENT_FILE_NAME_LENGTH = 180

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type PublicDocument = {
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

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return 0
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

export function parseDocumentLabel(raw: unknown): { label: string | null; error: string | null } {
  if (typeof raw !== 'string') {
    return { label: null, error: 'Le libellé du document est obligatoire.' }
  }

  const label = raw.trim()
  if (!label) {
    return { label: null, error: 'Le libellé du document est obligatoire.' }
  }
  if (label.length > MAX_DOCUMENT_LABEL_LENGTH) {
    return {
      label: null,
      error: `Le libellé ne doit pas dépasser ${MAX_DOCUMENT_LABEL_LENGTH} caractères.`,
    }
  }

  return { label, error: null }
}

export function normalizeDocumentFileName(raw: unknown): string {
  const withoutPath = asString(raw).split(/[\\/]/).pop() || ''
  const cleaned = withoutPath
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  let name = cleaned || 'document.pdf'
  if (!name.toLowerCase().endsWith('.pdf')) {
    name = `${name}.pdf`
  }

  if (name.length > MAX_DOCUMENT_FILE_NAME_LENGTH) {
    name = `${name.slice(0, MAX_DOCUMENT_FILE_NAME_LENGTH - 4)}.pdf`
  }

  return name
}

export function buildDocumentStoragePath(userId: string, documentId: string): string {
  if (!isUuid(userId)) {
    throw new Error('Identifiant utilisateur invalide.')
  }
  if (!isUuid(documentId)) {
    throw new Error('Identifiant document invalide.')
  }
  return `${userId}/cv/original/${documentId}.pdf`
}

export function validateDocumentStoragePath(storagePath: unknown, userId: string): storagePath is string {
  if (typeof storagePath !== 'string' || !isUuid(userId)) return false
  const escapedUserId = userId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^${escapedUserId}/cv/original/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.pdf$`, 'i')
  return pattern.test(storagePath)
}

export function isPdfBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  )
}

export function toPublicDocument(row: unknown): PublicDocument {
  const source = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>
  const fileName = asString(source.file_name) || 'document.pdf'
  const rawLabel = asString(source.label).trim()

  return {
    id: asString(source.id),
    type: asString(source.type) || 'cv_original',
    source: asString(source.source) || 'upload',
    label: rawLabel || fileName,
    fileName,
    sizeBytes: asNumber(source.size_bytes),
    version: Math.max(1, Math.trunc(asNumber(source.version) || 1)),
    parentDocumentId: typeof source.parent_document_id === 'string' ? source.parent_document_id : null,
    isPrimary: source.is_primary === true,
    status: asString(source.status) || 'actif',
    createdAt: typeof source.created_at === 'string' ? source.created_at : null,
    updatedAt: typeof source.updated_at === 'string' ? source.updated_at : null,
  }
}

export function isUniqueViolation(error: { code?: string | null } | null | undefined): boolean {
  return Boolean(error && error.code === '23505')
}

export function isCheckViolation(error: { code?: string | null } | null | undefined): boolean {
  return Boolean(error && error.code === '23514')
}
