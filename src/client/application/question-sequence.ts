import { RunEndReason, SequenceStop, type Question } from '../../shared/vocabulary'

export interface SequenceOutcome {
  readonly done: readonly Question[]
  readonly failed: readonly Question[]
  readonly stoppedAt: Question | null
  readonly reason: RunEndReason
}

const START: SequenceOutcome = { done: [], failed: [], stoppedAt: null, reason: RunEndReason.Completed }

function stops(reason: RunEndReason, rule: SequenceStop): boolean {
  return reason === RunEndReason.Aborted || (reason === RunEndReason.Failed && rule === SequenceStop.OnAbortOrFailure)
}

function withResult(outcome: SequenceOutcome, question: Question, reason: RunEndReason, rule: SequenceStop): SequenceOutcome {
  const failed = reason === RunEndReason.Failed ? [...outcome.failed, question] : outcome.failed
  if (stops(reason, rule)) return { ...outcome, failed, stoppedAt: question, reason }
  return { ...outcome, failed, done: [...outcome.done, question] }
}

export async function runSequence(
  questions: readonly Question[], runOne: (question: Question) => Promise<RunEndReason>, rule: SequenceStop, outcome: SequenceOutcome = START,
): Promise<SequenceOutcome> {
  const [question, ...rest] = questions
  if (question === undefined) return outcome
  const next = withResult(outcome, question, await runOne(question), rule)
  return next.stoppedAt === null ? runSequence(rest, runOne, rule, next) : next
}
