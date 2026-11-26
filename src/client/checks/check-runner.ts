import type { RunControl } from '../application/run-control'
import type { SignalLog } from '../application/signal-log'
import type { Reporter } from '../infrastructure/reporter'
import { ReportKind, RunEndReason, type Question } from '../../shared/vocabulary'

export interface CheckDeps {
  readonly signals: SignalLog
  readonly control: RunControl
  readonly now: () => number
}

export function runCheck(question: Question, _deps: CheckDeps, reporter: Reporter): Promise<RunEndReason> {
  reporter.report(question, ReportKind.Failure, question, { message: 'vérification non écrite' })
  return Promise.resolve(RunEndReason.Completed)
}
