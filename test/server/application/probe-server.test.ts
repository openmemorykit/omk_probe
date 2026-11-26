import { describe, expect, it } from 'vitest'
import { createProbeServer, type ServerPorts } from '../../../src/server/application/probe-server'
import { CONSOLE_SOURCE, ProbeCommand } from '../../../src/server/domain/command-parser'
import { REPORT_BUCKET } from '../../../src/server/domain/rate-limit'
import { AUTOMATIC_QUESTIONS } from '../../../src/questions/catalog'
import { NetEvent, Question, ReportKind, SequenceStop, Toggle } from '../../../src/shared/vocabulary'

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
const ESCAPE_CODE = 0x1b
const VERTICAL_TAB_CODE = 0x0b
const FORM_FEED_CODE = 0x0c
const LONG_KEY_LENGTH = 200
const ESCAPE = String.fromCharCode(ESCAPE_CODE)
const VERTICAL_TAB = String.fromCharCode(VERTICAL_TAB_CODE)
const FORM_FEED = String.fromCharCode(FORM_FEED_CODE)
const NULL_CHARACTER = String.fromCharCode(0)
const UNIT_SEPARATOR = 0x1f
const DEEP_LEVELS = 3000
const FUNCTION_KEYS = 2000
const LONG_KEY = 'k'.repeat(LONG_KEY_LENGTH)
const ROUNDS = 5
const BURST = 45
const SHORT_LINE = 512
const DEEP_WORD = 'profond'
const SIZE_WORD = 'caractères'
const HIDDEN_WORD = '(+7)'
const LIMITED_TWICE = 'coupés par le débit 2'
const ISSUE_COUNT = 10
const REASON_ISSUE_LENGTH = 80
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/
const ISSUE_PREFIX = 'data.'
const PAIR = '\u{1F600}'
const FORGED_KEYS = ['\n', '\r', CSI, `${ESCAPE}[`, VERTICAL_TAB, FORM_FEED, NULL_CHARACTER].map((separator) => `x${separator}${PREFIX} joueur 9 s1 stepDone forged {}`)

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
    expect(fake.sent).toEqual([{ playerId: PLAYER, event: NetEvent.Run, payload: { questions: [Question.S5], stop: SequenceStop.OnAbort } }])
  })

  it('sends the automatic questions on all', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleCommand(CONSOLE_SOURCE, [ProbeCommand.All, PLAYER])
    expect(fake.sent[0]?.payload).toEqual({ questions: AUTOMATIC_QUESTIONS, stop: SequenceStop.OnAbort })
  })

  it('sends a list of questions in one order on run', () => {
    const fake = fakePorts()
    createProbeServer(fake.ports, { traceByDefault: true }).handleCommand(CONSOLE_SOURCE, [ProbeCommand.Run, `${Question.S13b},${Question.S9}`, PLAYER])
    expect(fake.sent).toEqual([{ playerId: PLAYER, event: NetEvent.Run, payload: { questions: [Question.S13b, Question.S9], stop: SequenceStop.OnAbortOrFailure } }])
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
    expect(fake.lines.every((line) => !Array.from(line).some((char) => char.charCodeAt(0) <= UNIT_SEPARATOR || char === CSI))).toBe(true)
  })

  it('keeps the limit when hello is interleaved with reports', () => {
    const fake = fakePorts()
    const server = createProbeServer(fake.ports, { traceByDefault: true })
    Array.from({ length: ROUNDS }).forEach(() => {
      Array.from({ length: BURST }).forEach(() => server.handleReport(PLAYER, REPORT))
      server.handleHello(PLAYER)
    })
    expect(fake.lines.length).toBeLessThanOrEqual(REPORT_BUCKET.capacity)
  })

  it('counts the hello in the limiter and keeps what debug knows', () => {
    const fake = fakePorts()
    const server = createProbeServer(fake.ports, { traceByDefault: true })
    Array.from({ length: REPORT_BUCKET.capacity }).forEach(() => server.handleReport(PLAYER, REPORT))
    server.handleHello(PLAYER)
    server.handleReport(PLAYER, REPORT)
    server.handleCommand(CONSOLE_SOURCE, [ProbeCommand.Debug])
    expect(fake.lines.length).toBe(REPORT_BUCKET.capacity)
    expect(fake.replies.some((text) => text.includes(LABEL) && text.includes(LIMITED_TWICE))).toBe(true)
  })

  it('refuses a report nested too deep with a reason, and still limits it', () => {
    const fake = fakePorts()
    const server = createProbeServer(fake.ports, { traceByDefault: true })
    const deep = Array.from({ length: DEEP_LEVELS }).reduce<unknown>((inner) => [inner], 0)
    Array.from({ length: REPORT_BUCKET.capacity + 1 }).forEach(() => server.handleReport(PLAYER, { ...REPORT, data: { deep } }))
    expect(fake.lines.length).toBe(REPORT_BUCKET.capacity)
    expect(fake.lines[0]).toContain(DEEP_WORD)
  })

  it('refuses function keys for their size and writes a short line', () => {
    const fake = fakePorts()
    const data = Object.fromEntries(Array.from({ length: FUNCTION_KEYS }, (_, index) => [`${LONG_KEY}${index}`, () => 0]))
    createProbeServer(fake.ports, { traceByDefault: true }).handleReport(PLAYER, { ...REPORT, data })
    expect(fake.lines[0]).toContain(SIZE_WORD)
    expect(fake.lines[0]?.length).toBeLessThan(SHORT_LINE)
  })

  it('shortens the reason of a refusal to three issues of 80 characters', () => {
    const fake = fakePorts()
    const data = Object.fromEntries(Array.from({ length: ISSUE_COUNT }, (_, index) => [`${LONG_KEY}${index}`, () => 0]))
    createProbeServer(fake.ports, { traceByDefault: true }).handleReport(PLAYER, { ...REPORT, data })
    expect(fake.lines[0]).toContain(HIDDEN_WORD)
    expect(fake.lines[0]?.length).toBeLessThan(SHORT_LINE)
  })

  it('does not cut a surrogate pair when it shortens an issue', () => {
    const fake = fakePorts()
    const data = { [`${'k'.repeat(REASON_ISSUE_LENGTH - ISSUE_PREFIX.length - 1)}${PAIR}`]: () => 0 }
    createProbeServer(fake.ports, { traceByDefault: true }).handleReport(PLAYER, { ...REPORT, data })
    expect(fake.lines[0]).not.toMatch(LONE_SURROGATE)
  })
})
