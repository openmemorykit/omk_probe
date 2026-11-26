import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { RUN_MAX_QUESTIONS, RunPayloadSchema } from '../../src/shared/run-payload'
import { Question, SequenceStop } from '../../src/shared/vocabulary'

const UNKNOWN_QUESTION = 's99'

describe('RunPayloadSchema', () => {
  it('accepts a list of questions', () => {
    expect(v.is(RunPayloadSchema, { questions: [Question.S6, Question.S9], stop: SequenceStop.OnAbort })).toBe(true)
  })

  it('refuses an unknown question', () => {
    expect(v.is(RunPayloadSchema, { questions: [UNKNOWN_QUESTION], stop: SequenceStop.OnAbort })).toBe(false)
  })

  it('refuses an empty list or a list longer than the bound', () => {
    expect(v.is(RunPayloadSchema, { questions: [], stop: SequenceStop.OnAbort })).toBe(false)
    expect(v.is(RunPayloadSchema, { questions: Array.from({ length: RUN_MAX_QUESTIONS }, () => Question.S9), stop: SequenceStop.OnAbort })).toBe(true)
    expect(v.is(RunPayloadSchema, { questions: Array.from({ length: RUN_MAX_QUESTIONS + 1 }, () => Question.S9), stop: SequenceStop.OnAbort })).toBe(false)
  })

  it('requires a known stop rule', () => {
    expect(v.is(RunPayloadSchema, { questions: [Question.S9] })).toBe(false)
    expect(v.is(RunPayloadSchema, { questions: [Question.S9], stop: UNKNOWN_QUESTION })).toBe(false)
    expect(v.is(RunPayloadSchema, { questions: [Question.S9], stop: SequenceStop.OnAbortOrFailure })).toBe(true)
  })
})
