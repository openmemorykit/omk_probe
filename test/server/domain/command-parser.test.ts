import { describe, expect, it } from 'vitest'
import { CommandKind, CONSOLE_SOURCE, parseCommand, ProbeCommand } from '../../../src/server/domain/command-parser'
import { TraceScopeKind } from '../../../src/server/domain/trace-sessions'
import { ControlAction, Question, Toggle, VehicleKind } from '../../../src/shared/vocabulary'

const PLAYER_SOURCE = 7
const PLAYER_ID = '3'
const BAD_ID = 'abc'
const UNKNOWN_WORD = 'dance'

describe('parseCommand', () => {
  it('runs a question on the player named from the console', () => {
    expect(parseCommand(CONSOLE_SOURCE, [Question.S5, PLAYER_ID])).toEqual({ kind: CommandKind.RunQuestion, question: Question.S5, playerId: PLAYER_ID })
  })

  it('runs S13b like any question', () => {
    expect(parseCommand(CONSOLE_SOURCE, [Question.S13b, PLAYER_ID])).toEqual({ kind: CommandKind.RunQuestion, question: Question.S13b, playerId: PLAYER_ID })
  })

  it('runs a question on the caller in game', () => {
    expect(parseCommand(PLAYER_SOURCE, [Question.S1])).toEqual({ kind: CommandKind.RunQuestion, question: Question.S1, playerId: String(PLAYER_SOURCE) })
  })

  it('asks for a player id from the console', () => {
    expect(parseCommand(CONSOLE_SOURCE, [Question.S5]).kind).toBe(CommandKind.Usage)
  })

  it('refuses an id that is not a number', () => {
    expect(parseCommand(CONSOLE_SOURCE, [Question.S5, BAD_ID]).kind).toBe(CommandKind.Usage)
  })

  it('runs the automatic questions', () => {
    expect(parseCommand(CONSOLE_SOURCE, [ProbeCommand.All, PLAYER_ID])).toEqual({ kind: CommandKind.RunAutomatic, playerId: PLAYER_ID })
  })

  it('skips and stops', () => {
    expect(parseCommand(PLAYER_SOURCE, [ProbeCommand.Next])).toEqual({ kind: CommandKind.Control, action: ControlAction.Next, playerId: String(PLAYER_SOURCE) })
    expect(parseCommand(PLAYER_SOURCE, [ProbeCommand.Stop])).toEqual({ kind: CommandKind.Control, action: ControlAction.Stop, playerId: String(PLAYER_SOURCE) })
  })

  it('turns the trace off for everyone', () => {
    expect(parseCommand(CONSOLE_SOURCE, [ProbeCommand.Trace, Toggle.Off, ProbeCommand.All])).toEqual({ kind: CommandKind.Trace, on: false, scope: { kind: TraceScopeKind.Everyone } })
  })

  it('turns the trace on for everyone from the console without a target', () => {
    expect(parseCommand(CONSOLE_SOURCE, [ProbeCommand.Trace, Toggle.On])).toEqual({ kind: CommandKind.Trace, on: true, scope: { kind: TraceScopeKind.Everyone } })
  })

  it('turns the trace on for the caller in game', () => {
    expect(parseCommand(PLAYER_SOURCE, [ProbeCommand.Trace, Toggle.On])).toEqual({ kind: CommandKind.Trace, on: true, scope: { kind: TraceScopeKind.Player, playerId: String(PLAYER_SOURCE) } })
  })

  it('spawns a vehicle for a player', () => {
    expect(parseCommand(CONSOLE_SOURCE, [ProbeCommand.Vehicle, VehicleKind.Plane, PLAYER_ID])).toEqual({ kind: CommandKind.Vehicle, vehicle: VehicleKind.Plane, playerId: PLAYER_ID })
  })

  it('refuses an unknown vehicle or word', () => {
    expect(parseCommand(PLAYER_SOURCE, [ProbeCommand.Vehicle, UNKNOWN_WORD]).kind).toBe(CommandKind.Usage)
    expect(parseCommand(PLAYER_SOURCE, [UNKNOWN_WORD]).kind).toBe(CommandKind.Usage)
    expect(parseCommand(PLAYER_SOURCE, []).kind).toBe(CommandKind.Usage)
  })

  it('reads debug and config without a target', () => {
    expect(parseCommand(CONSOLE_SOURCE, [ProbeCommand.Debug])).toEqual({ kind: CommandKind.Debug })
    expect(parseCommand(CONSOLE_SOURCE, [ProbeCommand.Config])).toEqual({ kind: CommandKind.Config })
  })
})
