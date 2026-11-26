import type { StepPlan } from '../client/domain/step-plan'
import type { ValueOf } from '../shared/value-of'
import { Question } from '../shared/vocabulary'
import { S8_STEPS, S13_STEPS, S13B_STEPS } from './binding-steps'
import { S5_STEPS } from './camera-steps'
import { S1_STEPS, S2_STEPS } from './input-steps'
import { S3_STEPS, S4_STEPS } from './pause-steps'

export const PlanKind = { Steps: 'steps', Check: 'check' } as const
export type PlanKind = ValueOf<typeof PlanKind>

export type QuestionPlan =
  | { readonly kind: typeof PlanKind.Steps; readonly steps: readonly StepPlan[] }
  | { readonly kind: typeof PlanKind.Check }

const CHECK: QuestionPlan = { kind: PlanKind.Check }
const played = (steps: readonly StepPlan[]): QuestionPlan => ({ kind: PlanKind.Steps, steps })

export const QUESTION_PLANS: Readonly<Record<Question, QuestionPlan>> = {
  [Question.S1]: played(S1_STEPS),
  [Question.S2]: played(S2_STEPS),
  [Question.S3]: played(S3_STEPS),
  [Question.S4]: played(S4_STEPS),
  [Question.S5]: played(S5_STEPS),
  [Question.S6]: CHECK,
  [Question.S7]: CHECK,
  [Question.S8]: played(S8_STEPS),
  [Question.S9]: CHECK,
  [Question.S10]: CHECK,
  [Question.S11]: CHECK,
  [Question.S12]: CHECK,
  [Question.S13]: played(S13_STEPS),
  [Question.S13b]: played(S13B_STEPS),
  [Question.S14]: CHECK,
}

export const AUTOMATIC_QUESTIONS: readonly Question[] = [Question.S6, Question.S9, Question.S10, Question.S11, Question.S12, Question.S14]
