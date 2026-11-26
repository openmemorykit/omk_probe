import type { JsonObject } from '../../shared/json'
import { InvokerVia, PeerEvent } from '../../shared/peer-protocol'
import { NetEvent } from '../../shared/vocabulary'
import { wait } from '../infrastructure/wait'
import type { CheckDeps } from './check-deps'

const WAIT_MS = 1500

export async function checkInvoker(deps: CheckDeps): Promise<JsonObject> {
  const startedAt = deps.now()
  emitNet(NetEvent.InvokerRequest)
  emit(PeerEvent.TriggerInvoker)
  emit(PeerEvent.Invoker, { via: InvokerVia.Self })
  await wait(WAIT_MS)
  return { readings: deps.signals.since(startedAt).filter((entry) => entry.name === PeerEvent.Invoker).map((entry) => entry.data) }
}
