import { describe, expect, it } from 'vitest'
import { createProbeServer, type ServerPorts } from '../../../src/server/application/probe-server'
import { CONSOLE_SOURCE, ProbeCommand } from '../../../src/server/domain/command-parser'
import { REPORT_BUCKET } from '../../../src/server/domain/rate-limit'
import { AUTOMATIC_QUESTIONS } from '../../../src/questions/catalog'
import { NetEvent, Question, ReportKind, Toggle } from '../../../src/shared/vocabulary'

const PLAYER = '3'
const OTHER = '4'
const ABSENT = '9'
const START_MS = 5000
const VERSION = 'FXServer-master v1.0.0.38435 linux'
const LABEL = 's5.foot.none'
const REPORT = { question: Question.S5, kind: ReportKind.StepStarted, label: LABEL, data: {} }
const PREFIX = '[omk_probe]'
const ABSENT_WORD = 'absent'
const REFUSED_WORD = 'refusé'
const CSI_CODE = 0x9b
const CSI = String.fromCharCode(CSI_CODE)
const FORGED_KEYS = ['\n', '\r', CSI].map((separator) => `x${separator}${PREFIX} joueur 9 s1 stepDone forged {}`)
const LINE_BREAKS = /[\n\r]/

interface Sent { readonly playerId: string; readonly event: string; readonly payload: unknown }

function fakePorts(players: readonly string[] = [PLAYER, OTHER]): { ports: ServerPorts; lines: string[]; replies: string[]; sent: Sent[] } {
  const lines: string[] = []
  const replies: string[] = []
  const sent: Sent[] = []
  const ports: ServerPorts = {
    nowMs: () => START_MS,
    log: (line) => lines.push(line),
    reply: (_source, text) => replies.push(text),
    sendToPlayer: (playerId, event, payload) => sent.push({ playerId, event, payload }),
    playerExists: (playerId) => players.includes(playerId),
    connectedPlayers: () => players,
    serverVersion: () => VERSION,
  }
  return { ports, lines, replies, sent }
}

describe('probe server', () => {
  it('runs a question on a connected player', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleCommand(CONSOLE_SOURCE, [Question.S5, PLAYER])
    expect(fake.sent).toEqual([{ playerId: PLAYER, event: NetEvent.Run, payload: { questions: [Question.S5] } }])
  })

  it('sends the automatic questions on all', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleCommand(CONSOLE_SOURCE, [ProbeCommand.All, PLAYER])
    expect(fake.sent[0]?.payload).toEqual({ questions: AUTOMATIC_QUESTIONS })
  })

  it('refuses a player who is not connected', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleCommand(CONSOLE_SOURCE, [Question.S5, ABSENT])
    expect(fake.sent).toEqual([])
    expect(fake.replies.some((text) => text.includes(ABSENT_WORD))).toBe(true)
  })

  it('writes an accepted report as one line', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleReport(PLAYER, REPORT)
    expect(fake.lines).toEqual([`${PREFIX} joueur ${PLAYER} ${Question.S5} ${ReportKind.StepStarted} ${LABEL} {}`])
  })

  it('ignores reports from a player whose trace is off', () => {
    const fake = fakePorts()
    const server = createProbeServer(fake.ports, { traceByDefault: true })
    server.handleCommand(CONSOLE_SOURCE, [ProbeCommand.Trace, Toggle.Off, PLAYER])
    const before = fake.lines.length
    server.handleReport(PLAYER, REPORT)
    expect(fake.lines.length).toBe(before)
  })

  it('stops writing beyond the rate limit', () => {
    const fake = fakePorts()
    const server = createProbeServer(fake.ports, { traceByDefault: true })
    Array.from({ length: REPORT_BUCKET.capacity + 1 }).forEach(() => server.handleReport(PLAYER, REPORT))
    expect(fake.lines.length).toBe(REPORT_BUCKET.capacity)
  })

  it('writes why a report was refused', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleReport(PLAYER, { ...REPORT, kind: ABSENT_WORD })
    expect(fake.lines.some((line) => line.includes(REFUSED_WORD))).toBe(true)
  })

  it('tells every connected player when the trace changes for everyone', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleCommand(CONSOLE_SOURCE, [ProbeCommand.Trace, Toggle.Off, ProbeCommand.All])
    expect(fake.sent).toEqual([
      { playerId: PLAYER, event: NetEvent.Trace, payload: { on: false } },
      { playerId: OTHER, event: NetEvent.Trace, payload: { on: false } },
    ])
  })

  it('answers a hello with the trace state', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleHello(PLAYER)
    expect(fake.sent).toEqual([{ playerId: PLAYER, event: NetEvent.Trace, payload: { on: true } }])
  })

  it('lists the players and their last report in debug', () => {
    const fake = fakePorts()
    const server = createProbeServer(fake.ports, { traceByDefault: true })
    server.handleReport(PLAYER, REPORT)
    server.handleCommand(CONSOLE_SOURCE, [ProbeCommand.Debug])
    expect(fake.replies.some((text) => text.includes(PLAYER) && text.includes(LABEL))).toBe(true)
  })

  it.each(FORGED_KEYS)('keeps one line when a refused report carries a client key with a control character', (forgedKey) => {
    const fake = fakePorts()
    const data = { [forgedKey]: undefined }
    createProbeServer(fake.ports, { traceByDefault: true }).handleReport(PLAYER, { ...REPORT, data })
    expect(fake.lines.some((line) => line.includes(REFUSED_WORD))).toBe(true)
    expect(fake.lines.every((line) => !LINE_BREAKS.test(line) && !line.includes(CSI))).toBe(true)
  })
})
