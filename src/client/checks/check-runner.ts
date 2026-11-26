import type { Reporter } from '../infrastructure/reporter'
import { Question, ReportKind, RunEndReason } from '../../shared/vocabulary'
import { checkBindings } from './bindings'
import type { Check, CheckDeps } from './check-deps'
import { checkExports, checkLuaExports } from './exports'
import { checkFocusScope } from './focus-scope'
import { checkInvoker } from './invoker'
import { checkPageReach } from './page-reach'
import { checkRuntime } from './runtime'

const NO_CHECK = 'aucune vérification pour cette question'

const CHECKS: Readonly<Partial<Record<Question, Check>>> = {
  [Question.S6]: checkFocusScope,
  [Question.S7]: checkBindings,
  [Question.S9]: () => checkRuntime(),
  [Question.S10]: checkPageReach,
  [Question.S11]: checkInvoker,
  [Question.S12]: checkExports,
  [Question.S14]: () => checkLuaExports(),
}

export type { CheckDeps } from './check-deps'

export async function runCheck(question: Question, deps: CheckDeps, reporter: Reporter): Promise<RunEndReason> {
  const check = CHECKS[question]
  if (check === undefined) {
    reporter.report(question, ReportKind.Failure, question, { message: NO_CHECK })
    return RunEndReason.Completed
  }
  reporter.report(question, ReportKind.StepStarted, question, {})
  let failed = false
  try {
    reporter.report(question, ReportKind.CheckRecorded, question, await check(deps))
  } catch (failure) {
    failed = true
    reporter.report(question, ReportKind.Failure, question, { message: String(failure) })
  }
  const reason = deps.control.isStopped() ? RunEndReason.Aborted : failed ? RunEndReason.Failed : RunEndReason.Completed
  reporter.report(question, ReportKind.QuestionDone, question, { reason })
  return reason
}
