import { toJsonValue, type JsonObject, type JsonValue } from '../../shared/json'
import { PeerEvent, PeerExport } from '../../shared/peer-protocol'
import { ResourceName } from '../../shared/vocabulary'
import { wait } from '../infrastructure/wait'
import { signalsSince, type CheckDeps } from './check-deps'

const SHORT_WAIT_MS = 300
const SETTLE_LIMIT_MS = 1000
const STATE_WAIT_MS = 1000
const NOT_SETTLED = 'pas réglé en 1 s'
const NOT_A_FUNCTION = 'export absent ou qui n\'est pas une fonction'
const Round = { Before: 'before', Registered: 'registered', Warm: 'warm', Cold: 'cold' } as const

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof value === 'object' && value !== null && typeof Reflect.get(value, 'then') === 'function'
}

function settle(value: unknown): Promise<unknown> {
  if (!isThenable(value)) return Promise.resolve(value)
  return Promise.race([Promise.resolve(value), wait(SETTLE_LIMIT_MS).then(() => NOT_SETTLED)])
}

async function callPeerExport(name: string, payload: JsonValue): Promise<JsonObject> {
  const startedAt = GetGameTimer()
  try {
    const target: unknown = exports[ResourceName.Peer]?.[name]
    if (typeof target !== 'function') return { ok: false, error: NOT_A_FUNCTION, targetType: typeof target, returnedAfterMs: GetGameTimer() - startedAt }
    const returned: unknown = target(payload)
    const returnedAfterMs = GetGameTimer() - startedAt
    return { ok: true, returnedType: typeof returned, returnedAfterMs, value: toJsonValue(await settle(returned)) }
  } catch (failure) {
    return { ok: false, error: String(failure), returnedAfterMs: GetGameTimer() - startedAt }
  }
}

export async function checkExports(deps: CheckDeps): Promise<JsonObject> {
  const startedAt = deps.now()
  const before = await callPeerExport(PeerExport.Echo, Round.Before)
  emit(PeerEvent.RegisterExports)
  await wait(SHORT_WAIT_MS)
  const registered = await callPeerExport(PeerExport.Echo, Round.Registered)
  emit(PeerEvent.Hijack)
  await wait(SHORT_WAIT_MS)
  const warm = await callPeerExport(PeerExport.Echo, Round.Warm)
  const cold = await callPeerExport(PeerExport.EchoCold, Round.Cold)
  return { before, registered, warm, cold, signals: signalsSince(deps, startedAt) }
}

export async function checkLuaExports(): Promise<JsonObject> {
  const waited = await callPeerExport(PeerExport.Wait, null)
  const awaited = await callPeerExport(PeerExport.Await, null)
  const threaded = await callPeerExport(PeerExport.Thread, null)
  await wait(STATE_WAIT_MS)
  const stateAfter = await callPeerExport(PeerExport.State, null)
  return { wait: waited, await: awaited, thread: threaded, stateAfter }
}
