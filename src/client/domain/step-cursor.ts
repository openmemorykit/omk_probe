import type { ValueOf } from '../../shared/value-of'
import { RunEndReason, Situation, StepEndReason } from '../../shared/vocabulary'
import { StepEndKind, type StepEnd, type StepPlan } from './step-plan'

export const RunPhase = { Countdown: 'countdown', Running: 'running', Settling: 'settling', Done: 'done' } as const
export type RunPhase = ValueOf<typeof RunPhase>

export const WaitReason = { None: 'none', Situation: 'situation', PauseMenu: 'pauseMenu' } as const
export type WaitReason = ValueOf<typeof WaitReason>

export interface RunState {
  readonly steps: readonly StepPlan[]
  readonly index: number
  readonly phase: RunPhase
  readonly phaseStartedAtMs: number
  readonly presses: number
  readonly seen: readonly string[]
  readonly waitReason: WaitReason
}

export const CursorInputKind = { Tick: 'tick', Press: 'press', PageSubmit: 'pageSubmit', Skip: 'skip', Abort: 'abort' } as const
export type CursorInputKind = ValueOf<typeof CursorInputKind>

type TickInput = { readonly kind: typeof CursorInputKind.Tick; readonly nowMs: number; readonly situation: Situation; readonly pauseMenuOpen: boolean }

export type CursorInput =
  | TickInput
  | { readonly kind: typeof CursorInputKind.Press; readonly nowMs: number; readonly trigger: string }
  | { readonly kind: typeof CursorInputKind.PageSubmit; readonly nowMs: number }
  | { readonly kind: typeof CursorInputKind.Skip; readonly nowMs: number }
  | { readonly kind: typeof CursorInputKind.Abort; readonly nowMs: number }

export const EffectKind = { StartStep: 'startStep', EndStep: 'endStep', Waiting: 'waiting', Finish: 'finish' } as const
export type EffectKind = ValueOf<typeof EffectKind>

export type CursorEffect =
  | { readonly kind: typeof EffectKind.StartStep; readonly step: StepPlan }
  | { readonly kind: typeof EffectKind.EndStep; readonly step: StepPlan; readonly reason: StepEndReason }
  | { readonly kind: typeof EffectKind.Waiting; readonly step: StepPlan; readonly reason: WaitReason }
  | { readonly kind: typeof EffectKind.Finish; readonly reason: RunEndReason }

export interface CursorResult {
  readonly state: RunState
  readonly effects: readonly CursorEffect[]
}

export const COUNTDOWN_MS = 1500

export function startRun(steps: readonly StepPlan[], nowMs: number): RunState {
  return { steps, index: 0, phase: RunPhase.Countdown, phaseStartedAtMs: nowMs, presses: 0, seen: [], waitReason: WaitReason.None }
}

export function currentStep(state: RunState): StepPlan | null {
  return state.steps[state.index] ?? null
}

export function situationMet(required: Situation, actual: Situation): boolean {
  return required === Situation.Any || required === actual
}

export function advance(state: RunState, input: CursorInput): CursorResult {
  const plan = currentStep(state)
  if (state.phase === RunPhase.Done || plan === null) return unchanged(state)
  switch (input.kind) {
    case CursorInputKind.Tick: return tick(state, plan, input)
    case CursorInputKind.Press: return press(state, plan.end, input.trigger, input.nowMs)
    case CursorInputKind.PageSubmit: return submit(state, plan, input.nowMs)
    case CursorInputKind.Skip: return endStep(state, plan, StepEndReason.Skipped, input.nowMs)
    case CursorInputKind.Abort: return abort(state, plan)
  }
}

function tick(state: RunState, plan: StepPlan, input: TickInput): CursorResult {
  const elapsed = input.nowMs - state.phaseStartedAtMs
  switch (state.phase) {
    case RunPhase.Countdown: return tickCountdown(state, plan, input, elapsed)
    case RunPhase.Running: return elapsed < plan.maxDurationMs ? unchanged(state) : endStep(state, plan, timeoutReason(plan.end), input.nowMs)
    case RunPhase.Settling: return elapsed < settleMs(plan.end) ? unchanged(state) : endStep(state, plan, StepEndReason.Completed, input.nowMs)
    default: return unchanged(state)
  }
}

function tickCountdown(state: RunState, plan: StepPlan, input: TickInput, elapsed: number): CursorResult {
  const reason = waitReasonFor(plan, input)
  const waiting: CursorEffect[] = reason === state.waitReason ? [] : [{ kind: EffectKind.Waiting, step: plan, reason }]
  if (reason !== WaitReason.None) return { state: { ...state, waitReason: reason, phaseStartedAtMs: input.nowMs }, effects: waiting }
  if (elapsed < COUNTDOWN_MS) return { state: { ...state, waitReason: reason }, effects: waiting }
  const started = { ...state, phase: RunPhase.Running, phaseStartedAtMs: input.nowMs, waitReason: reason }
  return { state: started, effects: [...waiting, { kind: EffectKind.StartStep, step: plan }] }
}

function waitReasonFor(plan: StepPlan, input: TickInput): WaitReason {
  if (!situationMet(plan.requires, input.situation)) return WaitReason.Situation
  if (input.pauseMenuOpen) return WaitReason.PauseMenu
  return WaitReason.None
}

function press(state: RunState, end: StepEnd, trigger: string, nowMs: number): CursorResult {
  if (state.phase !== RunPhase.Running) return unchanged(state)
  if (end.kind === StepEndKind.Presses && end.triggers.includes(trigger)) {
    const presses = state.presses + 1
    return { state: presses < end.count ? { ...state, presses } : settle({ ...state, presses }, nowMs), effects: [] }
  }
  if (end.kind === StepEndKind.AllSeen && end.triggers.includes(trigger) && !state.seen.includes(trigger)) {
    const seen = [...state.seen, trigger]
    return { state: seen.length < end.triggers.length ? { ...state, seen } : settle({ ...state, seen }, nowMs), effects: [] }
  }
  return unchanged(state)
}

function submit(state: RunState, plan: StepPlan, nowMs: number): CursorResult {
  if (state.phase !== RunPhase.Running || plan.end.kind !== StepEndKind.Submit) return unchanged(state)
  return endStep(state, plan, StepEndReason.Completed, nowMs)
}

function endStep(state: RunState, plan: StepPlan, reason: StepEndReason, nowMs: number): CursorResult {
  const ended: CursorEffect = { kind: EffectKind.EndStep, step: plan, reason }
  if (state.index + 1 >= state.steps.length) {
    return { state: { ...state, phase: RunPhase.Done }, effects: [ended, { kind: EffectKind.Finish, reason: RunEndReason.Completed }] }
  }
  const next = { ...state, index: state.index + 1, phase: RunPhase.Countdown, phaseStartedAtMs: nowMs, presses: 0, seen: [], waitReason: WaitReason.None }
  return { state: next, effects: [ended] }
}

function abort(state: RunState, plan: StepPlan): CursorResult {
  const finished: CursorEffect = { kind: EffectKind.Finish, reason: RunEndReason.Aborted }
  const effects: CursorEffect[] = state.phase === RunPhase.Countdown ? [finished] : [{ kind: EffectKind.EndStep, step: plan, reason: StepEndReason.Aborted }, finished]
  return { state: { ...state, phase: RunPhase.Done }, effects }
}

function settle(state: RunState, nowMs: number): RunState {
  return { ...state, phase: RunPhase.Settling, phaseStartedAtMs: nowMs }
}

function timeoutReason(end: StepEnd): StepEndReason {
  return end.kind === StepEndKind.Timeout ? StepEndReason.Completed : StepEndReason.Timeout
}

function settleMs(end: StepEnd): number {
  return end.kind === StepEndKind.Presses || end.kind === StepEndKind.AllSeen ? end.settleMs : 0
}

function unchanged(state: RunState): CursorResult {
  return { state, effects: [] }
}
