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

async function recordCheck(question: Question, check: Check, deps: CheckDeps, reporter: Reporter): Promise<boolean> {
  try {
    reporter.report(question, ReportKind.CheckRecorded, question, await check(deps))
    return true
  } catch (failure) {
    reporter.report(question, ReportKind.Failure, question, { message: String(failure) })
    return false
  }
}

export async function runCheck(question: Question, deps: CheckDeps, reporter: Reporter): Promise<RunEndReason> {
  const check = CHECKS[question]
  if (check === undefined) {
    reporter.report(question, ReportKind.Failure, question, { message: NO_CHECK })
    return RunEndReason.Failed
  }
  reporter.report(question, ReportKind.StepStarted, question, {})
  const recorded = await recordCheck(question, check, deps, reporter)
  const reason = deps.control.isStopped() ? RunEndReason.Aborted : recorded ? RunEndReason.Completed : RunEndReason.Failed
  reporter.report(question, ReportKind.QuestionDone, question, { reason })
  return reason
}
