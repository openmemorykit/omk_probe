import type { Report } from '../../shared/report'

const PREFIX = '[omk_probe]'
const NO_QUESTION = '-'

export function formatReportLine(playerId: string, report: Report): string {
  return `${PREFIX} joueur ${playerId} ${report.question ?? NO_QUESTION} ${report.kind} ${report.label} ${JSON.stringify(report.data)}`
}

export function formatServerLine(text: string): string {
  return `${PREFIX} ${text}`
}
