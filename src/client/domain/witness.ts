import { PageKeyPhase, SignalSource, WitnessAnswer } from '../../shared/vocabulary'
import { signalName } from './step-record'

export const WitnessKey = { Yes: 'KeyY', No: 'KeyU' } as const

export const WITNESS_YES = signalName(SignalSource.PageKey, `${PageKeyPhase.Down}:${WitnessKey.Yes}`)
export const WITNESS_NO = signalName(SignalSource.PageKey, `${PageKeyPhase.Down}:${WitnessKey.No}`)

const ANSWERS: Readonly<Record<string, WitnessAnswer>> = { [WITNESS_YES]: WitnessAnswer.Yes, [WITNESS_NO]: WitnessAnswer.No }

export function answerFor(trigger: string): WitnessAnswer | null {
  return ANSWERS[trigger] ?? null
}
