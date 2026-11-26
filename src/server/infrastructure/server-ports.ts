import type { ServerPorts } from '../application/probe-server'
import { CONSOLE_SOURCE } from '../domain/command-parser'
import { ResourceName } from '../../shared/vocabulary'

const ChatEvent = { AddMessage: 'chat:addMessage' } as const
const Convar = { Version: 'version' } as const
const UNKNOWN_VERSION = 'version inconnue'

function connectedPlayers(): string[] {
  return Array.from({ length: GetNumPlayerIndices() }, (_, index) => GetPlayerFromIndex(index))
}

export function createServerPorts(): ServerPorts {
  return {
    nowMs: () => GetGameTimer(),
    log: (line) => console.log(line),
    reply: (source, text) => {
      if (source === CONSOLE_SOURCE) return console.log(text)
      emitNet(ChatEvent.AddMessage, source, { args: [ResourceName.Probe, text] })
    },
    sendToPlayer: (playerId, event, payload) => emitNet(event, playerId, payload),
    playerExists: (playerId) => connectedPlayers().includes(playerId),
    connectedPlayers,
    serverVersion: () => GetConvar(Convar.Version, UNKNOWN_VERSION),
  }
}
