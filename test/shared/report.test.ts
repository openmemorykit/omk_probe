import { describe, expect, it } from 'vitest'
import {
  parseReport, ParseStatus, REPORT_MAX_DEPTH, REPORT_MAX_JSON_LENGTH, REPORT_MAX_NODES, WITNESS_AFTER_MAX_MS, WITNESS_QUESTION_MAX_LENGTH,
} from '../../src/shared/report'
import { Question, ReportKind, WitnessAnswer } from '../../src/shared/vocabulary'

const LABEL = 's5.foot.none'
const VALID = { question: Question.S5, kind: ReportKind.StepRecorded, label: LABEL, data: { stepId: LABEL, dropped: 0 } }
const UNKNOWN_KIND = 'shout'
const KIND_PATH = 'kind'
const LABEL_PATH = 'label'
const FORGED_LABEL = 's1\n[omk_probe] joueur 2 s1 questionDone'
const ACCENTED_LABEL = 'véhicule'

const WITNESS_LABEL = 's5.foot.flash'
const WITNESS_DELAY_MS = 1840
const WITNESS = {
  question: Question.S5, kind: ReportKind.Witness, label: WITNESS_LABEL,
  data: { stepId: WITNESS_LABEL, question: 'As-tu vu un éclair ?', answer: WitnessAnswer.Yes, afterMs: WITNESS_DELAY_MS },
}
const UNKNOWN_ANSWER = 'maybe'
const ANSWER_KEY = 'answer'
const FRACTION_MS = 0.5
const DEEP_LEVELS = 3000
const HUGE_ARRAY_LENGTH = 200000
const NODE_MARGIN = 8
const FUNCTION_KEYS = 2000
const LONG_KEY_LENGTH = 200
const NESTING_MARGIN = 2
const LONG_KEY = 'k'.repeat(LONG_KEY_LENGTH)
const POISONED_LEVELS_ONCE_SLOW = 18
const POISONED_LEVELS = [POISONED_LEVELS_ONCE_SLOW, REPORT_MAX_DEPTH - NESTING_MARGIN]
const POISONED_BUDGET_MS = 50

function nest(levels: number, leaf: unknown = 0): unknown {
  return Array.from({ length: levels }).reduce<unknown>((inner) => [inner], leaf)
}

function timed<Result>(work: () => Result): { readonly result: Result; readonly durationMs: number } {
  const startedAt = Date.now()
  const result = work()
  return { result, durationMs: Date.now() - startedAt }
}

describe('parseReport', () => {
  it('accepts a well-formed report', () => {
    expect(parseReport(VALID)).toEqual({ status: ParseStatus.Accepted, report: VALID })
  })

  it('accepts a report outside any question', () => {
    const config = { ...VALID, question: null, kind: ReportKind.Config }
    expect(parseReport(config).status).toBe(ParseStatus.Accepted)
  })

  it('refuses a report larger than the limit before validating it', () => {
    const padding = 'x'.repeat(REPORT_MAX_JSON_LENGTH)
    expect(parseReport({ ...VALID, data: { padding } }).status).toBe(ParseStatus.TooLarge)
  })

  it('names the invalid field', () => {
    expect(parseReport({ ...VALID, kind: UNKNOWN_KIND })).toEqual({ status: ParseStatus.Invalid, issues: [KIND_PATH] })
  })

  it('refuses a label that could forge a console line, accepts an accented word', () => {
    expect(parseReport({ ...VALID, label: FORGED_LABEL })).toEqual({ status: ParseStatus.Invalid, issues: [LABEL_PATH] })
    expect(parseReport({ ...VALID, label: ACCENTED_LABEL }).status).toBe(ParseStatus.Accepted)
  })

  it('refuses a function hidden in the data', () => {
    expect(parseReport({ ...VALID, data: { leak: () => undefined } }).status).toBe(ParseStatus.Invalid)
  })

  it('refuses a report nested too deep without throwing', () => {
    const outcome = parseReport({ ...VALID, data: { deep: nest(DEEP_LEVELS) } })
    expect(outcome.status).toBe(ParseStatus.TooDeep)
  })

  it('accepts a report nested within the limit', () => {
    expect(parseReport({ ...VALID, data: { deep: nest(REPORT_MAX_DEPTH - NESTING_MARGIN) } }).status).toBe(ParseStatus.Accepted)
  })

  it('counts the keys whose value is a function', () => {
    const data = Object.fromEntries(Array.from({ length: FUNCTION_KEYS }, (_, index) => [`${LONG_KEY}${index}`, () => 0]))
    expect(parseReport({ ...VALID, data }).status).toBe(ParseStatus.TooLarge)
  })

  it('refuses what cannot be serialized without throwing', () => {
    expect(parseReport({ ...VALID, data: { big: BigInt(1) } }).status).toBe(ParseStatus.Invalid)
  })

  it('refuses a huge array without visiting more nodes than the budget', () => {
    const visited = { count: 0 }
    const huge = new Proxy(Array.from({ length: HUGE_ARRAY_LENGTH }, () => 0), {
      get: (target, key, receiver) => {
        visited.count += 1
        return Reflect.get(target, key, receiver) as unknown
      },
    })
    expect(parseReport({ ...VALID, data: { huge } }).status).toBe(ParseStatus.TooLarge)
    expect(visited.count).toBeLessThan(REPORT_MAX_NODES + NODE_MARGIN)
  })

  it('refuses the first level beyond the depth limit', () => {
    expect(parseReport({ ...VALID, data: { deep: nest(REPORT_MAX_DEPTH - 1) } }).status).toBe(ParseStatus.TooDeep)
  })

  it('accepts a witness answer, with or without a delay', () => {
    expect(parseReport(WITNESS)).toEqual({ status: ParseStatus.Accepted, report: WITNESS })
    expect(parseReport({ ...WITNESS, data: { ...WITNESS.data, answer: WitnessAnswer.None, afterMs: null } }).status).toBe(ParseStatus.Accepted)
  })

  it('bounds every field of a witness answer', () => {
    const refused = [
      { answer: UNKNOWN_ANSWER },
      { question: 'x'.repeat(WITNESS_QUESTION_MAX_LENGTH + 1) },
      { afterMs: WITNESS_AFTER_MAX_MS + 1 },
      { afterMs: -1 },
      { afterMs: FRACTION_MS },
      { stepId: FORGED_LABEL },
      { extra: true },
    ]
    refused.forEach((change) => expect(parseReport({ ...WITNESS, data: { ...WITNESS.data, ...change } }).status).toBe(ParseStatus.Invalid))
    const withoutAnswer = Object.fromEntries(Object.entries(WITNESS.data).filter(([key]) => key !== ANSWER_KEY))
    expect(parseReport({ ...WITNESS, data: withoutAnswer }).status).toBe(ParseStatus.Invalid)
  })

  it.each(POISONED_LEVELS)('refuses %i nested arrays around NaN quickly', (levels) => {
    const poisoned = { ...VALID, question: null, kind: ReportKind.Notice, data: { deep: nest(levels, Number.NaN) } }
    const { result, durationMs } = timed(() => parseReport(poisoned))
    expect(result.status).toBe(ParseStatus.Invalid)
    expect(durationMs).toBeLessThan(POISONED_BUDGET_MS)
  })

  it('refuses infinite numbers', () => {
    expect(parseReport({ ...VALID, data: { far: Number.POSITIVE_INFINITY } }).status).toBe(ParseStatus.Invalid)
    expect(parseReport({ ...VALID, data: { far: [Number.NEGATIVE_INFINITY] } }).status).toBe(ParseStatus.Invalid)
  })

  it('still accepts arrays and objects mixed within the limit', () => {
    const mixed = { rows: [{ name: 'a', values: [1, true, null] }, [['x'], { y: -0.5 }]] }
    expect(parseReport({ ...VALID, data: mixed })).toEqual({ status: ParseStatus.Accepted, report: { ...VALID, data: mixed } })
  })
})
