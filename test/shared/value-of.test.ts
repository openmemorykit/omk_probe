import { describe, expect, it } from 'vitest'
import { isMemberOf } from '../../src/shared/value-of'
import { Question } from '../../src/shared/vocabulary'

const UNKNOWN_WORD = 's15'

describe('isMemberOf', () => {
  it('accepts a value of the vocabulary', () => {
    expect(isMemberOf(Question, Question.S5)).toBe(true)
  })

  it('rejects a word outside the vocabulary', () => {
    expect(isMemberOf(Question, UNKNOWN_WORD)).toBe(false)
  })
})
