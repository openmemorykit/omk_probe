import type { JsonObject } from '../../shared/json'
import { PageSignal, ToPage } from '../../shared/page-protocol'
import { PeerEvent } from '../../shared/peer-protocol'
import { SignalSource } from '../../shared/vocabulary'
import { sendToPage } from '../infrastructure/page-bridge'
import { wait } from '../infrastructure/wait'
import type { CheckDeps } from './check-deps'

const PING_WAIT_MS = 2000
const RELOAD_WAIT_MS = 4000

export async function checkPageReach(deps: CheckDeps): Promise<JsonObject> {
  const pingAt = deps.now()
  emit(PeerEvent.PagePing)
  await wait(PING_WAIT_MS)
  const afterPing = deps.signals.since(pingAt)
  const reloadAt = deps.now()
  sendToPage({ type: ToPage.Reload })
  await wait(RELOAD_WAIT_MS)
  const afterReload = deps.signals.since(reloadAt)
  return {
    peerPingReceived: afterPing.some((entry) => entry.source === SignalSource.Page && entry.name === PageSignal.PeerPing),
    peerFetch: afterPing.find((entry) => entry.name === PeerEvent.PagePingResult)?.data ?? null,
    readyAfterReload: afterReload.filter((entry) => entry.name === PageSignal.Ready).map((entry) => ({ afterMs: entry.atMs - reloadAt, data: entry.data })),
  }
}
