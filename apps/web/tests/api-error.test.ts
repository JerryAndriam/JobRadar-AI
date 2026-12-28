import assert from 'node:assert/strict'
import test from 'node:test'
import { getApiErrorMessage } from '../app/utils/api-error.ts'

test('préfère le message fonctionnel imbriqué au message générique', () => {
  const error = {
    data: {
      message: 'Erreur profil',
      data: { message: 'Accès à la base de données refusé.' },
    },
  }

  assert.equal(getApiErrorMessage(error, 'Erreur inconnue.'), 'Accès à la base de données refusé.')
})

test('retombe sur le message top-level quand il n’y a pas de détail imbriqué', () => {
  const error = { data: { message: 'Authentification requise.' } }

  assert.equal(getApiErrorMessage(error, 'Erreur inconnue.'), 'Authentification requise.')
})

test('retombe sur le fallback quand l’erreur est vide ou non textuelle', () => {
  assert.equal(getApiErrorMessage(null, 'Impossible de charger le profil.'), 'Impossible de charger le profil.')
  assert.equal(
    getApiErrorMessage({ data: { message: { nested: true } } }, 'Impossible de charger le profil.'),
    'Impossible de charger le profil.',
  )
})
