import { RunEndReason, type Question } from '../../shared/vocabulary'

export interface SequenceOutcome {
  readonly done: readonly Question[]
  readonly stoppedAt: Question | null
  readonly reason: RunEndReason
}

export async function runSequence(questions: readonly Question[], runOne: (question: Question) => Promise<RunEndReason>): Promise<SequenceOutcome> {
  let done: readonly Question[] = []
  for (const question of questions) {
    const reason = await runOne(question)
    if (reason !== RunEndReason.Completed) return { done, stoppedAt: question, reason }
    done = [...done, question]
  }
  return { done, stoppedAt: null, reason: RunEndReason.Completed }
}
