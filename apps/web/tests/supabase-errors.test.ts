import assert from 'node:assert/strict'
import test from 'node:test'
import { throwSupabaseError } from '../server/utils/supabase-errors.ts'

function captureThrown(fn: () => never): any {
  const originalConsoleError = console.error
  console.error = () => {}
  try {
    try {
      fn()
    } catch (error) {
      return error
    }
    throw new Error('La fonction aurait dû lever une erreur.')
  } finally {
    console.error = originalConsoleError
  }
}

test('transforme un refus de permission en 503 avec un message actionnable', () => {
  const thrown = captureThrown(() =>
    throwSupabaseError(
      { code: '42501', message: 'permission denied for table profiles' },
      'Erreur profil',
      'Impossible de charger le profil.',
    ),
  )

  assert.equal(thrown.statusCode, 503)
  assert.match(thrown.data.message, /migrations Supabase/i)
  assert.match(thrown.data.message, /droits/i)
})

test('masque le détail technique d’une erreur générique et conserve un message clair', () => {
  const thrown = captureThrown(() =>
    throwSupabaseError(
      { code: '42P01', message: 'relation "public.profiles" does not exist' },
      'Erreur profil',
      'Impossible de charger le profil.',
    ),
  )

  assert.equal(thrown.statusCode, 500)
  assert.equal(thrown.data.message, 'Impossible de charger le profil.')
  assert.doesNotMatch(thrown.data.message, /relation|profiles/)
})
