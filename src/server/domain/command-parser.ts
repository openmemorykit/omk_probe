import { RUN_MAX_QUESTIONS } from '../../shared/run-payload'
import { isMemberOf, type ValueOf } from '../../shared/value-of'
import { ControlAction, Question, Toggle, VehicleKind } from '../../shared/vocabulary'
import { TraceScopeKind, type TraceScope } from './trace-sessions'

export const ProbeCommand = { All: 'all', Run: 'run', Next: 'next', Stop: 'stop', Debug: 'debug', Trace: 'trace', Vehicle: 'vehicle', Config: 'config' } as const
export type ProbeCommand = ValueOf<typeof ProbeCommand>

export const CommandKind = {
  RunQuestion: 'runQuestion', RunAutomatic: 'runAutomatic', RunSequence: 'runSequence', Control: 'control', Debug: 'debug',
  Trace: 'trace', Vehicle: 'vehicle', Config: 'config', Usage: 'usage',
} as const
export type CommandKind = ValueOf<typeof CommandKind>

export type ParsedCommand =
  | { readonly kind: typeof CommandKind.RunQuestion; readonly question: Question; readonly playerId: string }
  | { readonly kind: typeof CommandKind.RunAutomatic; readonly playerId: string }
  | { readonly kind: typeof CommandKind.RunSequence; readonly questions: readonly Question[]; readonly playerId: string }
  | { readonly kind: typeof CommandKind.Control; readonly action: ControlAction; readonly playerId: string }
  | { readonly kind: typeof CommandKind.Debug }
  | { readonly kind: typeof CommandKind.Trace; readonly on: boolean; readonly scope: TraceScope }
  | { readonly kind: typeof CommandKind.Vehicle; readonly vehicle: VehicleKind; readonly playerId: string }
  | { readonly kind: typeof CommandKind.Config }
  | { readonly kind: typeof CommandKind.Usage; readonly reason: string }

export const CONSOLE_SOURCE = 0
export const USAGE = 'Usage : omk_probe s1…s14|s13b [id] | all [id] | run s13b,s9,… [id] | next [id] | stop [id] | vehicle car|bike|plane|clear [id] | trace on|off [id|all] | debug | config'
const PLAYER_ID_PATTERN = /^\d+$/
const QUESTION_SEPARATOR = ','
const CONSOLE_NEEDS_ID = 'Depuis la console, ajoute l\'id du joueur.'

export function parseCommand(source: number, args: readonly string[]): ParsedCommand {
  const [word, first, second, ...extra] = args
  if (word === undefined) return usage(USAGE)
  if (isMemberOf(Question, word)) return withPlayer(source, first, (playerId) => ({ kind: CommandKind.RunQuestion, question: word, playerId }))
  switch (word) {
    case ProbeCommand.Run: return extra.length > 0 ? usage(USAGE) : parseRun(source, first, second)
    case ProbeCommand.All: return withPlayer(source, first, (playerId) => ({ kind: CommandKind.RunAutomatic, playerId }))
    case ProbeCommand.Next: return withPlayer(source, first, (playerId) => ({ kind: CommandKind.Control, action: ControlAction.Next, playerId }))
    case ProbeCommand.Stop: return withPlayer(source, first, (playerId) => ({ kind: CommandKind.Control, action: ControlAction.Stop, playerId }))
    case ProbeCommand.Vehicle: return parseVehicle(source, first, second)
    case ProbeCommand.Trace: return parseTrace(source, first, second)
    case ProbeCommand.Debug: return { kind: CommandKind.Debug }
    case ProbeCommand.Config: return { kind: CommandKind.Config }
    default: return usage(USAGE)
  }
}

function withPlayer(source: number, explicit: string | undefined, build: (playerId: string) => ParsedCommand): ParsedCommand {
  if (explicit !== undefined) return PLAYER_ID_PATTERN.test(explicit) ? build(explicit) : usage(`Id de joueur invalide : ${explicit}`)
  if (source === CONSOLE_SOURCE) return usage(CONSOLE_NEEDS_ID)
  return build(String(source))
}

function parseRun(source: number, list: string | undefined, target: string | undefined): ParsedCommand {
  const words = list?.split(QUESTION_SEPARATOR) ?? []
  const questions = words.filter((word) => isMemberOf(Question, word))
  if (words.length === 0 || questions.length !== words.length || questions.length > RUN_MAX_QUESTIONS) return usage(USAGE)
  return withPlayer(source, target, (playerId) => ({ kind: CommandKind.RunSequence, questions, playerId }))
}

function parseVehicle(source: number, kind: string | undefined, target: string | undefined): ParsedCommand {
  if (kind === undefined || !isMemberOf(VehicleKind, kind)) return usage(USAGE)
  return withPlayer(source, target, (playerId) => ({ kind: CommandKind.Vehicle, vehicle: kind, playerId }))
}

function parseTrace(source: number, toggle: string | undefined, target: string | undefined): ParsedCommand {
  if (toggle === undefined || !isMemberOf(Toggle, toggle)) return usage(USAGE)
  const on = toggle === Toggle.On
  if (target === ProbeCommand.All || (target === undefined && source === CONSOLE_SOURCE)) {
    return { kind: CommandKind.Trace, on, scope: { kind: TraceScopeKind.Everyone } }
  }
  return withPlayer(source, target, (playerId) => ({ kind: CommandKind.Trace, on, scope: { kind: TraceScopeKind.Player, playerId } }))
}

function usage(reason: string): ParsedCommand {
  return { kind: CommandKind.Usage, reason }
}
