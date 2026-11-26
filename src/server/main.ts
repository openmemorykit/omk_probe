import { createProbeServer } from './application/probe-server'
import { createServerPorts } from './infrastructure/server-ports'
import { InvokerVia, PeerEvent } from '../shared/peer-protocol'
import { Convar, NetEvent, ResourceName } from '../shared/vocabulary'

const TRACE_ON = 1
const GameEvent = { PlayerDropped: 'playerDropped' } as const

function safely(label: string, action: () => void): void {
  try {
    action()
  } catch (failure) {
    console.log(`[omk_probe] erreur dans ${label} : ${String(failure)}`)
  }
}

if (GetCurrentResourceName() !== ResourceName.Probe) {
  console.log(`[omk_probe] refus : la ressource doit s'appeler ${ResourceName.Probe}, les pages postent vers ce nom.`)
} else {
  const server = createProbeServer(createServerPorts(), { traceByDefault: GetConvarInt(Convar.Trace, TRACE_ON) === TRACE_ON })
  RegisterCommand(ResourceName.Probe, (source: number, args: string[]) => safely('commande', () => server.handleCommand(source, args)), true)
  onNet(NetEvent.Hello, () => { const playerId = String(source); safely('hello', () => server.handleHello(playerId)) })
  onNet(NetEvent.Report, (payload: unknown) => { const playerId = String(source); safely('compte rendu', () => server.handleReport(playerId, payload)) })
  onNet(NetEvent.InvokerRequest, () => emitNet(PeerEvent.Invoker, source, { via: InvokerVia.Server }))
  on(GameEvent.PlayerDropped, () => { const playerId = String(source); safely('départ', () => server.handleDropped(playerId)) })
  server.logConfig()
}
