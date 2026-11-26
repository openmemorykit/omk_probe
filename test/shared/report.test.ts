import { describe, expect, it } from 'vitest'
import { parseReport, ParseStatus, REPORT_MAX_DEPTH, REPORT_MAX_JSON_LENGTH, REPORT_MAX_NODES } from '../../src/shared/report'
import { Question, ReportKind } from '../../src/shared/vocabulary'

const LABEL = 's5.foot.none'
const VALID = { question: Question.S5, kind: ReportKind.StepRecorded, label: LABEL, data: { stepId: LABEL, dropped: 0 } }
const UNKNOWN_KIND = 'shout'
const KIND_PATH = 'kind'
const LABEL_PATH = 'label'
const FORGED_LABEL = 's1\n[omk_probe] joueur 2 s1 questionDone'
const ACCENTED_LABEL = 'véhicule'

const DEEP_LEVELS = 3000
const HUGE_ARRAY_LENGTH = 200000
const NODE_MARGIN = 8
const FUNCTION_KEYS = 2000
const LONG_KEY_LENGTH = 200
const NESTING_MARGIN = 2
const LONG_KEY = 'k'.repeat(LONG_KEY_LENGTH)

function nest(levels: number): unknown {
  return Array.from({ length: levels }).reduce<unknown>((inner) => [inner], 0)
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
})
