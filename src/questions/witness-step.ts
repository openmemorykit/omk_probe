import { step, StepEndKind, type StepPlan } from '../client/domain/step-plan'
import { WITNESS_NO, WITNESS_YES } from '../client/domain/witness'
import { BLOCK_ALL, FOCUS_PAD_KEEP_OFF } from './settings'

export const WITNESS_MS = 20000
const KEYS = 'Y pour oui, U pour non.'

export function witnessStep(id: string, question: string): StepPlan {
  return step(id, `${question} ${KEYS}`, {
    witness: question,
    focus: FOCUS_PAD_KEEP_OFF,
    blocking: BLOCK_ALL,
    end: { kind: StepEndKind.Presses, triggers: [WITNESS_YES, WITNESS_NO], count: 1, settleMs: 0 },
    maxDurationMs: WITNESS_MS,
  })
}
