import type { JsonObject } from '../../shared/json'
import { ReportKind, type Question, type RunEndReason, type SequenceStop } from '../../shared/vocabulary'
import { runSequence } from './question-sequence'
import type { RunControl } from './run-control'

export interface QuestionRunPorts {
  readonly control: RunControl
  readonly runOne: (question: Question) => Promise<RunEndReason>
  readonly report: (question: Question | null, kind: ReportKind, label: string, data: JsonObject) => void
}

const Label = { Busy: 'occupé', Sequence: 'enchaînement' } as const

export async function runQuestions(ports: QuestionRunPorts, questions: readonly Question[], rule: SequenceStop): Promise<void> {
  if (!ports.control.begin()) return ports.report(null, ReportKind.Failure, Label.Busy, { questions: [...questions] })
  try {
    const outcome = await runSequence(questions, (question) => {
      ports.control.enterQuestion()
      return ports.runOne(question)
    }, rule)
    if (questions.length <= 1) return
    ports.report(null, ReportKind.Notice, Label.Sequence, { questions: [...questions], rule, ...outcome, done: [...outcome.done], failed: [...outcome.failed] })
  } finally {
    ports.control.end()
  }
}
