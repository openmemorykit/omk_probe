import { AUTOMATIC_QUESTIONS } from '../../questions/catalog'
import type { JsonObject } from '../../shared/json'
import { parseReport, ParseStatus, REPORT_MAX_JSON_LENGTH, type ParseOutcome } from '../../shared/report'
import { NetEvent, SequenceStop, Toggle } from '../../shared/vocabulary'
import { CommandKind, parseCommand, type ParsedCommand } from '../domain/command-parser'
import { fullBucket, REPORT_BUCKET, takeToken, type TokenBucket } from '../domain/rate-limit'
import { formatReportLine, formatServerLine } from '../domain/report-line'
import { createTraceSessions, forgetPlayer, isTraced, setTrace, TraceScopeKind, type TraceSessions } from '../domain/trace-sessions'

export interface ServerPorts {
  readonly nowMs: () => number
  readonly log: (line: string) => void
  readonly reply: (source: number, text: string) => void
  readonly sendToPlayer: (playerId: string, event: NetEvent, payload: JsonObject) => void
  readonly playerExists: (playerId: string) => boolean
  readonly connectedPlayers: () => readonly string[]
  readonly serverVersion: () => string
}

export interface ProbeServer {
  handleCommand(source: number, args: readonly string[]): void
  handleReport(playerId: string, payload: unknown): void
  handleHello(playerId: string): void
  handleDropped(playerId: string): void
  logConfig(): void
}

interface PlayerState {
  readonly bucket: TokenBucket
  readonly lastReport: string
  readonly limited: number
}

export interface ServerState {
  readonly sessions: TraceSessions
  readonly players: Readonly<Record<string, PlayerState>>
}

type Order = Extract<ParsedCommand, { playerId: string }>
type TraceCommand = Extract<ParsedCommand, { kind: typeof CommandKind.Trace }>

const NO_REPORT = 'aucun'
const REASON_ISSUES = 3
const REASON_ISSUE_LENGTH = 80
const toggleWord = (on: boolean): string => (on ? Toggle.On : Toggle.Off)
const freshPlayer = (nowMs: number): PlayerState => ({ bucket: fullBucket(REPORT_BUCKET, nowMs), lastReport: NO_REPORT, limited: 0 })
const playerState = (state: ServerState, playerId: string, nowMs: number): PlayerState => state.players[playerId] ?? freshPlayer(nowMs)
const withPlayer = (state: ServerState, playerId: string, player: PlayerState): ServerState => ({ ...state, players: { ...state.players, [playerId]: player } })

export function initialServerState(traceByDefault: boolean): ServerState {
  return { sessions: createTraceSessions(traceByDefault), players: {} }
}

export function admitReport(state: ServerState, playerId: string, nowMs: number): { state: ServerState; allowed: boolean } {
  const player = playerState(state, playerId, nowMs)
  const taken = takeToken(player.bucket, REPORT_BUCKET, nowMs)
  const limited = taken.allowed ? player.limited : player.limited + 1
  return { state: withPlayer(state, playerId, { ...player, bucket: taken.bucket, limited }), allowed: taken.allowed }
}

function refusalReason(issues: readonly string[]): string {
  const shown = issues.slice(0, REASON_ISSUES).map((issue) => Array.from(issue).slice(0, REASON_ISSUE_LENGTH).join(''))
  const hidden = issues.length - shown.length
  return hidden > 0 ? `${shown.join(', ')} (+${hidden})` : shown.join(', ')
}

function describeReason(outcome: Exclude<ParseOutcome, { status: typeof ParseStatus.Accepted }>): string {
  switch (outcome.status) {
    case ParseStatus.TooLarge: return `${outcome.length} caractères`
    case ParseStatus.TooDeep: return `profondeur au-delà de ${outcome.maxDepth}`
    case ParseStatus.Invalid: return refusalReason(outcome.issues)
  }
}

function describeReport(state: ServerState, playerId: string, payload: unknown, nowMs: number): { state: ServerState; line: string | null } {
  const outcome = parseReport(payload)
  if (outcome.status !== ParseStatus.Accepted) {
    return { state, line: formatServerLine(`compte rendu refusé, joueur ${playerId} : ${describeReason(outcome)}`) }
  }
  const player = playerState(state, playerId, nowMs)
  const updated = { ...player, lastReport: `${outcome.report.kind} ${outcome.report.label}` }
  return { state: withPlayer(state, playerId, updated), line: formatReportLine(playerId, outcome.report) }
}

function orderMessage(order: Order): [NetEvent, JsonObject] {
  switch (order.kind) {
    case CommandKind.RunQuestion: return [NetEvent.Run, { questions: [order.question], stop: SequenceStop.OnAbort }]
    case CommandKind.RunAutomatic: return [NetEvent.Run, { questions: [...AUTOMATIC_QUESTIONS], stop: SequenceStop.OnAbort }]
    case CommandKind.RunSequence: return [NetEvent.Run, { questions: [...order.questions], stop: SequenceStop.OnAbortOrFailure }]
    case CommandKind.Control: return [NetEvent.Control, { action: order.action }]
    case CommandKind.Vehicle: return [NetEvent.Vehicle, { vehicle: order.vehicle }]
  }
}

function debugLines(state: ServerState, connected: readonly string[], nowMs: number): string[] {
  const header = `debug : ${connected.length} joueur(s), journal par défaut ${toggleWord(state.sessions.defaultOn)}`
  const rows = connected.map((playerId) => {
    const player = playerState(state, playerId, nowMs)
    return `joueur ${playerId} : journal ${toggleWord(isTraced(state.sessions, playerId))}, dernier compte rendu ${player.lastReport}, coupés par le débit ${player.limited}`
  })
  return [header, ...rows]
}

function configLine(state: ServerState, version: string): string {
  return `config : journal par défaut ${toggleWord(state.sessions.defaultOn)}, débit ${REPORT_BUCKET.capacity} (+${REPORT_BUCKET.refillPerSecond}/s), taille max ${REPORT_MAX_JSON_LENGTH}, ${version}`
}

class ProbeServerRuntime implements ProbeServer {
  private readonly ports: ServerPorts
  private state: ServerState

  constructor(ports: ServerPorts, traceByDefault: boolean) {
    this.ports = ports
    this.state = initialServerState(traceByDefault)
  }

  handleCommand(source: number, args: readonly string[]): void {
    const command = parseCommand(source, args)
    switch (command.kind) {
      case CommandKind.Usage: return this.ports.reply(source, command.reason)
      case CommandKind.Debug: return debugLines(this.state, this.ports.connectedPlayers(), this.ports.nowMs()).forEach((line) => this.ports.reply(source, line))
      case CommandKind.Config: return this.ports.reply(source, configLine(this.state, this.ports.serverVersion()))
      case CommandKind.Trace: return this.applyTrace(source, command)
      default: return this.sendOrder(source, command)
    }
  }

  handleReport(playerId: string, payload: unknown): void {
    if (!isTraced(this.state.sessions, playerId)) return
    const nowMs = this.ports.nowMs()
    const admitted = admitReport(this.state, playerId, nowMs)
    this.state = admitted.state
    if (!admitted.allowed) return
    const described = describeReport(this.state, playerId, payload, nowMs)
    this.state = described.state
    if (described.line !== null) this.ports.log(described.line)
  }

  handleHello(playerId: string): void {
    const admitted = admitReport(this.state, playerId, this.ports.nowMs())
    this.state = admitted.state
    if (!admitted.allowed) return
    const on = isTraced(this.state.sessions, playerId)
    this.ports.sendToPlayer(playerId, NetEvent.Trace, { on })
    this.ports.log(formatServerLine(`joueur ${playerId} prêt, journal ${toggleWord(on)}`))
  }

  handleDropped(playerId: string): void {
    const players = Object.fromEntries(Object.entries(this.state.players).filter(([id]) => id !== playerId))
    this.state = { sessions: forgetPlayer(this.state.sessions, playerId), players }
    this.ports.log(formatServerLine(`joueur ${playerId} parti`))
  }

  logConfig(): void {
    this.ports.log(formatServerLine(configLine(this.state, this.ports.serverVersion())))
  }

  private sendOrder(source: number, order: Order): void {
    if (!this.ports.playerExists(order.playerId)) return this.ports.reply(source, `Joueur ${order.playerId} absent.`)
    const [event, payload] = orderMessage(order)
    this.ports.sendToPlayer(order.playerId, event, payload)
    this.announce(source, `ordre ${order.kind} ${JSON.stringify(payload)} envoyé au joueur ${order.playerId}`)
  }

  private applyTrace(source: number, command: TraceCommand): void {
    this.state = { ...this.state, sessions: setTrace(this.state.sessions, command.scope, command.on) }
    const targets = command.scope.kind === TraceScopeKind.Everyone ? this.ports.connectedPlayers() : [command.scope.playerId]
    targets.filter((playerId) => this.ports.playerExists(playerId)).forEach((playerId) => {
      this.ports.sendToPlayer(playerId, NetEvent.Trace, { on: isTraced(this.state.sessions, playerId) })
    })
    this.announce(source, `journal ${toggleWord(command.on)} pour ${targets.join(', ') || NO_REPORT}`)
  }

  private announce(source: number, text: string): void {
    this.ports.log(formatServerLine(text))
    this.ports.reply(source, text)
  }
}

export function createProbeServer(ports: ServerPorts, options: { readonly traceByDefault: boolean }): ProbeServer {
  return new ProbeServerRuntime(ports, options.traceByDefault)
}
