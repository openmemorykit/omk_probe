import type { Report } from '../../shared/report'

const PREFIX = '[omk_probe]'
const NO_QUESTION = '-'
const HEX_RADIX = 16
const ESCAPE_DIGITS = 4
const LINE_FEED = 0x0a
const CARRIAGE_RETURN = 0x0d
const DELETE = 0x7f
const APPLICATION_PROGRAM_COMMAND = 0x9f
const LINE_SEPARATOR = 0x2028
const PARAGRAPH_SEPARATOR = 0x2029
const LEFT_TO_RIGHT_EMBEDDING = 0x202a
const RIGHT_TO_LEFT_OVERRIDE = 0x202e
const LEFT_TO_RIGHT_ISOLATE = 0x2066
const POP_DIRECTIONAL_ISOLATE = 0x2069
const ESCAPED_RANGES = [
  { from: LINE_FEED, to: LINE_FEED },
  { from: CARRIAGE_RETURN, to: CARRIAGE_RETURN },
  { from: DELETE, to: APPLICATION_PROGRAM_COMMAND },
  { from: LINE_SEPARATOR, to: PARAGRAPH_SEPARATOR },
  { from: LEFT_TO_RIGHT_EMBEDDING, to: RIGHT_TO_LEFT_OVERRIDE },
  { from: LEFT_TO_RIGHT_ISOLATE, to: POP_DIRECTIONAL_ISOLATE },
]
const ESCAPED_CHARACTERS = new RegExp(`[${ESCAPED_RANGES.map((range) => `${String.fromCharCode(range.from)}-${String.fromCharCode(range.to)}`).join('')}]`, 'g')

export function formatReportLine(playerId: string, report: Report): string {
  const data = escapeCharacters(JSON.stringify(report.data))
  return `${PREFIX} joueur ${playerId} ${report.question ?? NO_QUESTION} ${report.kind} ${report.label} ${data}`
}

export function formatServerLine(text: string): string {
  return `${PREFIX} ${escapeCharacters(text)}`
}

function escapeCharacters(json: string): string {
  return json.replace(ESCAPED_CHARACTERS, (char) => `\\u${char.charCodeAt(0).toString(HEX_RADIX).padStart(ESCAPE_DIGITS, '0')}`)
}
