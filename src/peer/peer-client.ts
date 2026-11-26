import { PEER_MAPPINGS, registerMappings } from '../client/infrastructure/mappings'
import { PageCallback, ToPage } from '../shared/page-protocol'
import { InvokerVia, PeerEvent, PeerExport, type EchoResult } from '../shared/peer-protocol'
import { ResourceName } from '../shared/vocabulary'

const NO_INVOKER = ''
const GameEvent = { ResourceStop: 'onResourceStop' } as const
const WATCHED_STOPS: readonly string[] = [ResourceName.Peer, ResourceName.Probe]

function reportFocus(): void {
  emit(PeerEvent.FocusRead, { sender: ResourceName.Peer, focused: IsNuiFocused(), keepInput: IsNuiFocusKeepingInput() })
}

function echo(payload: unknown): EchoResult {
  return { echoedBy: ResourceName.Peer, invoker: GetInvokingResource() ?? NO_INVOKER, payload }
}

on(PeerEvent.TakeFocus, (setting: { readonly keepInput?: boolean } | null) => {
  SetNuiFocus(true, false)
  SetNuiFocusKeepInput(setting?.keepInput === true)
  reportFocus()
})
on(PeerEvent.ReleaseFocus, () => {
  SetNuiFocus(false, false)
  SetNuiFocusKeepInput(false)
  reportFocus()
})
on(GameEvent.ResourceStop, (resourceName: string) => {
  if (!WATCHED_STOPS.includes(resourceName)) return
  SetNuiFocus(false, false)
  SetNuiFocusKeepInput(false)
})
on(PeerEvent.PagePing, () => SendNuiMessage(JSON.stringify({ type: ToPage.PeerPing })))
RegisterNuiCallbackType(PageCallback.FetchResult)
on(`__cfx_nui:${PageCallback.FetchResult}`, (body: unknown, reply: (answer: object) => void) => {
  emit(PeerEvent.PagePingResult, body)
  reply({})
})
on(PeerEvent.TriggerInvoker, () => emit(PeerEvent.Invoker, { via: InvokerVia.Peer }))
on(PeerEvent.RegisterExports, () => {
  exports(PeerExport.Echo, echo)
  exports(PeerExport.EchoCold, echo)
  emit(PeerEvent.ExportsRegistered, { names: [PeerExport.Echo, PeerExport.EchoCold] })
})
registerMappings(PEER_MAPPINGS, (command) => emit(PeerEvent.Mapping, { command }))
