import { describe, expect, it } from 'vitest'
import { runSequence } from '../../../src/client/application/question-sequence'
import { Question, RunEndReason, SequenceStop } from '../../../src/shared/vocabulary'

function scripted(outcomes: Partial<Record<Question, RunEndReason>>): { played: Question[]; runOne: (question: Question) => Promise<RunEndReason> } {
  const played: Question[] = []
  const runOne = (question: Question): Promise<RunEndReason> => {
    played.push(question)
    return Promise.resolve(outcomes[question] ?? RunEndReason.Completed)
  }
  return { played, runOne }
}

describe('runSequence', () => {
  it('plays every question in order, one after the other', async () => {
    const script = scripted({})
    const outcome = await runSequence([Question.S13b, Question.S9, Question.S6], script.runOne, SequenceStop.OnAbortOrFailure)
    expect(script.played).toEqual([Question.S13b, Question.S9, Question.S6])
    expect(outcome).toEqual({ done: [Question.S13b, Question.S9, Question.S6], failed: [], stoppedAt: null, reason: RunEndReason.Completed })
  })

  it('waits for a question to end before starting the next one', async () => {
    let finishFirst: (reason: RunEndReason) => void = () => undefined
    const played: Question[] = []
    const runOne = (question: Question): Promise<RunEndReason> => {
      played.push(question)
      return question === Question.S13b ? new Promise((resolve) => { finishFirst = resolve }) : Promise.resolve(RunEndReason.Completed)
    }
    const running = runSequence([Question.S13b, Question.S9], runOne, SequenceStop.OnAbortOrFailure)
    await Promise.resolve()
    expect(played).toEqual([Question.S13b])
    finishFirst(RunEndReason.Completed)
    await running
    expect(played).toEqual([Question.S13b, Question.S9])
  })

  it('stops on a failed question and says where, when failures stop the run', async () => {
    const script = scripted({ [Question.S9]: RunEndReason.Failed })
    const outcome = await runSequence([Question.S13b, Question.S9, Question.S6], script.runOne, SequenceStop.OnAbortOrFailure)
    expect(script.played).toEqual([Question.S13b, Question.S9])
    expect(outcome).toEqual({ done: [Question.S13b], failed: [Question.S9], stoppedAt: Question.S9, reason: RunEndReason.Failed })
  })

  it('notes a failed question and goes on, when only an abort stops the run', async () => {
    const script = scripted({ [Question.S10]: RunEndReason.Failed })
    const outcome = await runSequence([Question.S6, Question.S10, Question.S11], script.runOne, SequenceStop.OnAbort)
    expect(script.played).toEqual([Question.S6, Question.S10, Question.S11])
    expect(outcome).toEqual({ done: [Question.S6, Question.S10, Question.S11], failed: [Question.S10], stoppedAt: null, reason: RunEndReason.Completed })
  })

  it('stops on an aborted question whatever the rule', async () => {
    for (const rule of Object.values(SequenceStop)) {
      const script = scripted({ [Question.S13b]: RunEndReason.Aborted })
      const outcome = await runSequence([Question.S13b, Question.S9], script.runOne, rule)
      expect(script.played).toEqual([Question.S13b])
      expect(outcome).toEqual({ done: [], failed: [], stoppedAt: Question.S13b, reason: RunEndReason.Aborted })
    }
  })
})
