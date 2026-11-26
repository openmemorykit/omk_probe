import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { RunPayloadSchema } from '../../src/shared/run-payload'
import { Question } from '../../src/shared/vocabulary'

const UNKNOWN_QUESTION = 's99'

describe('RunPayloadSchema', () => {
  it('accepts a list of questions', () => {
    expect(v.is(RunPayloadSchema, { questions: [Question.S6, Question.S9] })).toBe(true)
  })

  it('refuses an unknown question', () => {
    expect(v.is(RunPayloadSchema, { questions: [UNKNOWN_QUESTION] })).toBe(false)
  })
})
