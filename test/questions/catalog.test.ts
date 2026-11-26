import { describe, expect, it } from 'vitest'
import { StepEndKind, type StepPlan } from '../../src/client/domain/step-plan'
import { edgeName, signalName } from '../../src/client/domain/step-record'
import { AUTOMATIC_QUESTIONS, PlanKind, QUESTION_PLANS } from '../../src/questions/catalog'
import { S13_STEPS, S13B_STEPS } from '../../src/questions/binding-steps'
import { S2_STEPS } from '../../src/questions/input-steps'
import { Control, ControlGroup, PAD_CONTROLS } from '../../src/shared/controls'
import { ControlRead, Question, SignalSource, WatchedValue } from '../../src/shared/vocabulary'

const SENTENCE_END = '.'
const ID_SEPARATOR = '.'
const NO_NAME = ''
const S13B_STEP_COUNT = 2
const VOICE_EDGES = [edgeName(ControlRead.Disabled, ControlGroup.Player, Control.PushToTalk), edgeName(ControlRead.Normal, ControlGroup.Player, Control.PushToTalk)]
const SIGNAL_PREFIXES = Object.values(SignalSource).map((source) => signalName(source, NO_NAME))

const isSignal = (trigger: string): boolean => SIGNAL_PREFIXES.some((prefix) => trigger.startsWith(prefix))

function triggersOf(planned: StepPlan): readonly string[] {
  const ending = planned.end.kind === StepEndKind.Presses || planned.end.kind === StepEndKind.AllSeen ? planned.end.triggers : []
  return [...ending, ...(planned.closeOnPress?.triggers ?? [])]
}

function unwatchedTriggers(planned: StepPlan): string[] {
  const watched = planned.watch.controls.map((control) => edgeName(control.read, control.group, control.control))
  return triggersOf(planned).filter((trigger) => !isSignal(trigger) && !watched.includes(trigger)).map((trigger) => `${planned.id} ${trigger}`)
}

const playedSteps = Object.entries(QUESTION_PLANS).flatMap(([question, plan]) =>
  plan.kind === PlanKind.Steps ? plan.steps.map((planned) => ({ question, planned })) : [],
)

describe('question catalog', () => {
  it('has a plan for every question', () => {
    expect(Object.keys(QUESTION_PLANS).sort()).toEqual(Object.values(Question).sort())
  })

  it('prefixes every step id with its question, without duplicates', () => {
    const ids = playedSteps.map(({ planned }) => planned.id)
    expect(playedSteps.every(({ question, planned }) => planned.id.startsWith(question + ID_SEPARATOR))).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('writes every instruction as a sentence', () => {
    expect(playedSteps.every(({ planned }) => planned.instruction.endsWith(SENTENCE_END))).toBe(true)
  })

  it('runs only checks automatically', () => {
    expect(AUTOMATIC_QUESTIONS.every((question) => QUESTION_PLANS[question].kind === PlanKind.Check)).toBe(true)
  })

  it('ends a closing step on its own triggers', () => {
    const closing = playedSteps.map(({ planned }) => planned).filter((planned) => planned.closeOnPress !== null)
    expect(closing.every((planned) => planned.end.kind === StepEndKind.Presses && planned.end.triggers === planned.closeOnPress?.triggers)).toBe(true)
  })

  it('waits for every pad control in S2', () => {
    const expected = PAD_CONTROLS.map((control) => edgeName(ControlRead.Disabled, ControlGroup.Player, control))
    expect(S2_STEPS.every((planned) => planned.end.kind === StepEndKind.AllSeen && planned.end.triggers.join() === expected.join())).toBe(true)
  })

  it('watches every control trigger of every step, closing triggers included', () => {
    expect(playedSteps.flatMap(({ planned }) => unwatchedTriggers(planned))).toEqual([])
  })

  it('plays S13b in two steps of S13 length, focus taken with keepInput off and push-to-talk enabled', () => {
    const voiceStepMs = S13_STEPS[0]?.maxDurationMs
    expect(QUESTION_PLANS[Question.S13b]).toEqual({ kind: PlanKind.Steps, steps: S13B_STEPS })
    expect(S13B_STEPS).toHaveLength(S13B_STEP_COUNT)
    S13B_STEPS.forEach((planned) => {
      expect(planned.maxDurationMs).toBe(voiceStepMs)
      expect(planned.end.kind).toBe(StepEndKind.Timeout)
      expect(planned.focus?.focus).toBe(true)
      expect(planned.focus?.keepInput).toBe(false)
      expect(planned.blocking.allControls).toBe(true)
      expect(planned.blocking.enabled).toEqual([Control.PushToTalk])
      expect(planned.watch.controls.map((watched) => edgeName(watched.read, watched.group, watched.control))).toEqual(VOICE_EDGES)
      expect(planned.watch.values).toContain(WatchedValue.Talking)
    })
    expect(S13B_STEPS.map((planned) => planned.focus?.cursor)).toEqual([true, false])
  })
})
