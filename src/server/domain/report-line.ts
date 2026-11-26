import type { Report } from '../../shared/report'

const PREFIX = '[omk_probe]'
const NO_QUESTION = '-'
const HEX_RADIX = 16
const ESCAPE_DIGITS = 4
const LINE_SEPARATOR = 0x2028
const PARAGRAPH_SEPARATOR = 0x2029
const NEXT_LINE = 0x85
const LINE_SEPARATOR_CODES = [LINE_SEPARATOR, PARAGRAPH_SEPARATOR, NEXT_LINE]
const LINE_SEPARATORS = new RegExp(`[${String.fromCharCode(...LINE_SEPARATOR_CODES)}]`, 'g')

export function formatReportLine(playerId: string, report: Report): string {
  const data = escapeSeparators(JSON.stringify(report.data))
  return `${PREFIX} joueur ${playerId} ${report.question ?? NO_QUESTION} ${report.kind} ${report.label} ${data}`
}

export function formatServerLine(text: string): string {
  return `${PREFIX} ${text}`
}

function escapeSeparators(json: string): string {
  return json.replace(LINE_SEPARATORS, (char) => `\\u${char.charCodeAt(0).toString(HEX_RADIX).padStart(ESCAPE_DIGITS, '0')}`)
}
