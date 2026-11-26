import type { JsonObject, JsonValue } from '../../shared/json'
import { PeerEvent } from '../../shared/peer-protocol'
import { applyFocus, releaseFocus } from '../infrastructure/native-actions'
import { wait } from '../infrastructure/wait'
import { signalsSince, type CheckDeps } from './check-deps'

const PHASE_MS = 600
const FocusPhase = { Baseline: 'baseline', ProbeFocus: 'probeFocus', PeerFocus: 'peerFocus', PeerRelease: 'peerRelease', ProbeRelease: 'probeRelease' } as const

const PHASES: readonly (readonly [string, () => void])[] = [
  [FocusPhase.Baseline, () => undefined],
  [FocusPhase.ProbeFocus, () => applyFocus({ focus: true, cursor: false, keepInput: true })],
  [FocusPhase.PeerFocus, () => emit(PeerEvent.TakeFocus, { keepInput: false })],
  [FocusPhase.PeerRelease, () => emit(PeerEvent.ReleaseFocus)],
  [FocusPhase.ProbeRelease, () => releaseFocus()],
]

export async function checkFocusScope(deps: CheckDeps): Promise<JsonObject> {
  const startedAt = deps.now()
  let readings: readonly JsonValue[] = []
  for (const [phase, act] of PHASES) {
    act()
    await wait(PHASE_MS)
    readings = [...readings, { phase, afterMs: deps.now() - startedAt, probeFocused: IsNuiFocused(), probeKeepInput: IsNuiFocusKeepingInput() }]
  }
  return { readings, signals: signalsSince(deps, startedAt) }
}
