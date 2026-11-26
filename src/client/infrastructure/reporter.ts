import type { JsonObject } from '../../shared/json'
import { LABEL_MAX_LENGTH } from '../../shared/report'
import { NetEvent, type Question, type ReportKind } from '../../shared/vocabulary'

export interface Reporter {
  report(question: Question | null, kind: ReportKind, label: string, data: JsonObject): void
  setTrace(on: boolean): void
  traceKnown(): boolean
}

const NO_QUESTION = '-'

export function createReporter(): Reporter {
  let trace: boolean | null = null
  return {
    report(question, kind, label, data) {
      console.log(`[omk_probe] ${question ?? NO_QUESTION} ${kind} ${label} ${JSON.stringify(data)}`)
      if (trace === true) emitNet(NetEvent.Report, { question, kind, label: label.slice(0, LABEL_MAX_LENGTH), data })
    },
    setTrace(on) { trace = on },
    traceKnown() { return trace !== null },
  }
}
