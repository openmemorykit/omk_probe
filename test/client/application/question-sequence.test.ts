import { describe, expect, it } from 'vitest'
import { runSequence } from '../../../src/client/application/question-sequence'
import { Question, RunEndReason } from '../../../src/shared/vocabulary'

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
    const outcome = await runSequence([Question.S13b, Question.S9, Question.S6], script.runOne)
    expect(script.played).toEqual([Question.S13b, Question.S9, Question.S6])
    expect(outcome).toEqual({ done: [Question.S13b, Question.S9, Question.S6], stoppedAt: null, reason: RunEndReason.Completed })
  })

  it('waits for a question to end before starting the next one', async () => {
    let finishFirst: (reason: RunEndReason) => void = () => undefined
    const played: Question[] = []
    const runOne = (question: Question): Promise<RunEndReason> => {
      played.push(question)
      return question === Question.S13b ? new Promise((resolve) => { finishFirst = resolve }) : Promise.resolve(RunEndReason.Completed)
    }
    const running = runSequence([Question.S13b, Question.S9], runOne)
    await Promise.resolve()
    expect(played).toEqual([Question.S13b])
    finishFirst(RunEndReason.Completed)
    await running
    expect(played).toEqual([Question.S13b, Question.S9])
  })

  it('stops on a failed question and says where', async () => {
    const script = scripted({ [Question.S9]: RunEndReason.Failed })
    const outcome = await runSequence([Question.S13b, Question.S9, Question.S6], script.runOne)
    expect(script.played).toEqual([Question.S13b, Question.S9])
    expect(outcome).toEqual({ done: [Question.S13b], stoppedAt: Question.S9, reason: RunEndReason.Failed })
  })

  it('stops on an aborted question', async () => {
    const script = scripted({ [Question.S13b]: RunEndReason.Aborted })
    const outcome = await runSequence([Question.S13b, Question.S9], script.runOne)
    expect(script.played).toEqual([Question.S13b])
    expect(outcome).toEqual({ done: [], stoppedAt: Question.S13b, reason: RunEndReason.Aborted })
  })
})
