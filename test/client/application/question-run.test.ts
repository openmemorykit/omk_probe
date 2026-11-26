import { describe, expect, it } from 'vitest'
import { runQuestions, type QuestionRunPorts } from '../../../src/client/application/question-run'
import { createRunControl } from '../../../src/client/application/run-control'
import type { JsonObject } from '../../../src/shared/json'
import { Question, ReportKind, RunEndReason, SequenceStop } from '../../../src/shared/vocabulary'

interface Sent { readonly kind: ReportKind; readonly data: JsonObject }

function portsWith(runOne: QuestionRunPorts['runOne']): { ports: QuestionRunPorts; sent: Sent[] } {
  const sent: Sent[] = []
  const ports: QuestionRunPorts = { control: createRunControl(), runOne, report: (_question, kind, _label, data) => { sent.push({ kind, data }) } }
  return { ports, sent }
}

describe('runQuestions', () => {
  it('drops a skip asked during one question before the next one starts', async () => {
    const skipSeenBy: Partial<Record<Question, boolean>> = {}
    const { ports } = portsWith((question) => {
      if (question === Question.S1) ports.control.skip()
      else skipSeenBy[question] = ports.control.takeSkip()
      return Promise.resolve(RunEndReason.Completed)
    })
    await runQuestions(ports, [Question.S1, Question.S7], SequenceStop.OnAbortOrFailure)
    expect(skipSeenBy).toEqual({ [Question.S7]: false })
  })

  it('keeps a skip asked during the current question for that question', async () => {
    const skipSeen: boolean[] = []
    const { ports } = portsWith(() => {
      ports.control.skip()
      skipSeen.push(ports.control.takeSkip())
      return Promise.resolve(RunEndReason.Completed)
    })
    await runQuestions(ports, [Question.S7], SequenceStop.OnAbortOrFailure)
    expect(skipSeen).toEqual([true])
  })

  it('refuses a second run while one is going and frees the control after', async () => {
    let finish: (reason: RunEndReason) => void = () => undefined
    const { ports, sent } = portsWith(() => new Promise((resolve) => { finish = resolve }))
    const first = runQuestions(ports, [Question.S7], SequenceStop.OnAbortOrFailure)
    await runQuestions(ports, [Question.S9], SequenceStop.OnAbortOrFailure)
    expect(sent.map((report) => report.kind)).toEqual([ReportKind.Failure])
    finish(RunEndReason.Completed)
    await first
    expect(ports.control.begin()).toBe(true)
  })

  it('reports the outcome of a sequence of several questions', async () => {
    const { ports, sent } = portsWith(() => Promise.resolve(RunEndReason.Completed))
    await runQuestions(ports, [Question.S1, Question.S7], SequenceStop.OnAbort)
    expect(sent).toEqual([{
      kind: ReportKind.Notice,
      data: { questions: [Question.S1, Question.S7], rule: SequenceStop.OnAbort, done: [Question.S1, Question.S7], failed: [], stoppedAt: null, reason: RunEndReason.Completed },
    }])
  })
})
