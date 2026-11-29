import { expect, test } from 'vitest'
import { canSubmit, erase, pressDigit } from './answerInput'

test('digits are appended, up to three', () => {
  expect(pressDigit('', '5')).toBe('5')
  expect(pressDigit('12', '0')).toBe('120')
  expect(pressDigit('120', '4')).toBe('120')
})

test('a leading zero is ignored', () => {
  expect(pressDigit('', '0')).toBe('')
})

test('erase removes the last digit', () => {
  expect(erase('12')).toBe('1')
  expect(erase('')).toBe('')
})

test('only a typed answer can be submitted', () => {
  expect(canSubmit('')).toBe(false)
  expect(canSubmit('7')).toBe(true)
})
