import type { Report } from '../../shared/report'

const PREFIX = '[omk_probe]'
const NO_QUESTION = '-'
const HEX_RADIX = 16
const ESCAPE_DIGITS = 4
const UNIT_SEPARATOR = 0x1f
const DELETE = 0x7f
const APPLICATION_PROGRAM_COMMAND = 0x9f
const ARABIC_LETTER_MARK = 0x061c
const LEFT_TO_RIGHT_MARK = 0x200e
const RIGHT_TO_LEFT_MARK = 0x200f
const BYTE_ORDER_MARK = 0xfeff
const LINE_SEPARATOR = 0x2028
const PARAGRAPH_SEPARATOR = 0x2029
const LEFT_TO_RIGHT_EMBEDDING = 0x202a
const RIGHT_TO_LEFT_OVERRIDE = 0x202e
const LEFT_TO_RIGHT_ISOLATE = 0x2066
const POP_DIRECTIONAL_ISOLATE = 0x2069
const ESCAPED_RANGES = [
  { from: 0, to: UNIT_SEPARATOR },
  { from: DELETE, to: APPLICATION_PROGRAM_COMMAND },
  { from: LINE_SEPARATOR, to: PARAGRAPH_SEPARATOR },
  { from: LEFT_TO_RIGHT_EMBEDDING, to: RIGHT_TO_LEFT_OVERRIDE },
  { from: LEFT_TO_RIGHT_ISOLATE, to: POP_DIRECTIONAL_ISOLATE },
  { from: ARABIC_LETTER_MARK, to: ARABIC_LETTER_MARK },
  { from: LEFT_TO_RIGHT_MARK, to: RIGHT_TO_LEFT_MARK },
  { from: BYTE_ORDER_MARK, to: BYTE_ORDER_MARK },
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
