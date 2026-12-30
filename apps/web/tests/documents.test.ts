import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildDocumentStoragePath,
  isPdfBytes,
  MAX_DOCUMENT_BYTES,
  normalizeDocumentFileName,
  parseDocumentLabel,
  toPublicDocument,
  validateDocumentStoragePath,
} from '../server/utils/documents.ts'

test('parseDocumentLabel nettoie un libellé valide', () => {
  assert.deepEqual(parseDocumentLabel('  CV développeur web  '), {
    label: 'CV développeur web',
    error: null,
  })
})

test('parseDocumentLabel refuse un libellé vide ou trop long', () => {
  assert.equal(parseDocumentLabel('   ').label, null)
  assert.match(String(parseDocumentLabel('   ').error), /libellé/i)
  assert.equal(parseDocumentLabel('a'.repeat(121)).label, null)
  assert.equal(parseDocumentLabel({}).label, null)
})

test('normalizeDocumentFileName supprime les chemins et force le PDF', () => {
  assert.equal(normalizeDocumentFileName('C:\\fakepath\\CV dev.pdf'), 'CV dev.pdf')
  assert.equal(normalizeDocumentFileName('cv-variante'), 'cv-variante.pdf')
  assert.equal(normalizeDocumentFileName('   '), 'document.pdf')
  assert.equal(normalizeDocumentFileName('cv\nweb.pdf'), 'cvweb.pdf')
})

test('buildDocumentStoragePath construit un chemin privé par utilisateur', () => {
  const userId = '11111111-1111-4111-8111-111111111111'
  const documentId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  const path = buildDocumentStoragePath(userId, documentId)
  assert.equal(path, `${userId}/cv/original/${documentId}.pdf`)
  assert.equal(validateDocumentStoragePath(path, userId), true)
  assert.equal(validateDocumentStoragePath(path, '22222222-2222-4222-8222-222222222222'), false)
  assert.equal(validateDocumentStoragePath(`${userId}/cv/original/../secret.pdf`, userId), false)
  assert.equal(validateDocumentStoragePath(`${userId}/cv/original/${documentId}.txt`, userId), false)
})

test('buildDocumentStoragePath refuse des identifiants invalides', () => {
  assert.throws(() => buildDocumentStoragePath('pas-un-uuid', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'))
  assert.throws(() =>
    buildDocumentStoragePath('11111111-1111-4111-8111-111111111111', 'pas-un-uuid'),
  )
})

test('isPdfBytes vérifie la signature PDF réelle', () => {
  assert.equal(isPdfBytes(new TextEncoder().encode('%PDF-1.7\nrest')), true)
  assert.equal(isPdfBytes(new TextEncoder().encode('PK\u0003\u0004zip')), false)
  assert.equal(isPdfBytes(new TextEncoder().encode('%PDF')), false)
  assert.equal(isPdfBytes(new Uint8Array()), false)
})

test('la limite de taille document est de 10 Mo', () => {
  assert.equal(MAX_DOCUMENT_BYTES, 10 * 1024 * 1024)
})

test('toPublicDocument expose des métadonnées camelCase sans chemin de stockage', () => {
  const document = toPublicDocument({
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    user_id: '11111111-1111-4111-8111-111111111111',
    type: 'cv_original',
    source: 'upload',
    storage_path: '11111111-1111-4111-8111-111111111111/cv/original/doc.pdf',
    file_name: 'cv.pdf',
    label: null,
    mime_type: 'application/pdf',
    size_bytes: '12345',
    version: 2,
    parent_document_id: null,
    is_primary: true,
    status: 'actif',
    created_at: '2026-12-30T10:00:00.000Z',
    updated_at: '2026-12-30T10:05:00.000Z',
  })

  assert.deepEqual(document, {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    type: 'cv_original',
    source: 'upload',
    label: 'cv.pdf',
    fileName: 'cv.pdf',
    sizeBytes: 12345,
    version: 2,
    parentDocumentId: null,
    isPrimary: true,
    status: 'actif',
    createdAt: '2026-12-30T10:00:00.000Z',
    updatedAt: '2026-12-30T10:05:00.000Z',
  })
  assert.equal('storage_path' in document, false)
  assert.equal('storagePath' in document, false)
})
