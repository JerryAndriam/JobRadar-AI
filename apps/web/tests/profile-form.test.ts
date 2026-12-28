import assert from 'node:assert/strict'
import test from 'node:test'
import {
  EXPERIENCE_RANGE_OPTIONS,
  numberOrNull,
  rangeToYears,
  yearsToRange,
} from '../app/utils/profile-form.ts'

test('numberOrNull accepte les nombres issus des champs numériques', () => {
  assert.equal(numberOrNull(3), 3)
  assert.equal(numberOrNull(0), 0)
})

test('numberOrNull accepte les chaînes, virgules et valeurs vides', () => {
  assert.equal(numberOrNull('3.5'), 3.5)
  assert.equal(numberOrNull(' 3,5 '), 3.5)
  assert.equal(numberOrNull(''), null)
  assert.equal(numberOrNull('   '), null)
  assert.equal(numberOrNull(null), null)
  assert.equal(numberOrNull(undefined), null)
})

test('numberOrNull refuse les valeurs non finies ou invalides', () => {
  assert.equal(numberOrNull('abc'), null)
  assert.equal(numberOrNull(Number.NaN), null)
  assert.equal(numberOrNull(Number.POSITIVE_INFINITY), null)
})

test('yearsToRange convertit les années existantes vers la bonne plage', () => {
  assert.equal(yearsToRange(null), '')
  assert.equal(yearsToRange(0), '0-1')
  assert.equal(yearsToRange(0.5), '0-1')
  assert.equal(yearsToRange(1), '1-3')
  assert.equal(yearsToRange(2.9), '1-3')
  assert.equal(yearsToRange(3), '3-5')
  assert.equal(yearsToRange(4.9), '3-5')
  assert.equal(yearsToRange(5), '5-10')
  assert.equal(yearsToRange(9.9), '5-10')
  assert.equal(yearsToRange(10), '10+')
  assert.equal(yearsToRange(25), '10+')
})

test('rangeToYears renvoie une valeur numérique représentative', () => {
  assert.equal(rangeToYears(''), null)
  assert.equal(rangeToYears('inconnue'), null)
  for (const option of EXPERIENCE_RANGE_OPTIONS) {
    const value = rangeToYears(option.value)
    assert.equal(typeof value, 'number')
    assert.equal(yearsToRange(value), option.value)
  }
})
