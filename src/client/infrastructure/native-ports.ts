import type { RunnerPorts } from '../application/runner-ports'
import { ToPage } from '../../shared/page-protocol'
import { ReportKind } from '../../shared/vocabulary'
import { applyBlocking, applyFocus, blockCamera, blockGuardControls, releaseFocus, restoreCamera } from './native-actions'
import { isHeld, readAxes, readCamera, readEdges, readSituation, readValues } from './native-readers'
import { sendToPage, stepMessage, waitingMessage } from './page-bridge'
import type { Reporter } from './reporter'

const FRAME_LABEL = 'frame'

export function createNativePorts(reporter: Reporter): RunnerPorts {
  let tickHandle: number | null = null
  let frameFailed = false
  const guardedFrame = (onFrame: () => void) => (): void => {
    try {
      onFrame()
    } catch (failure) {
      if (!frameFailed) reporter.report(null, ReportKind.Failure, FRAME_LABEL, { message: String(failure) })
      frameFailed = true
    }
  }
  return {
    stamp: () => ({ frame: GetFrameCount(), atMs: GetGameTimer() }),
    startFrameLoop: (onFrame) => { frameFailed = false; tickHandle = setTick(guardedFrame(onFrame)) },
    stopFrameLoop: () => { if (tickHandle !== null) clearTick(tickHandle); tickHandle = null },
    applyFocus,
    setKeepInput: (keepInput) => SetNuiFocusKeepInput(keepInput),
    releaseFocus,
    applyBlocking,
    blockGuardControls,
    blockCamera,
    readEdges,
    readAxes,
    readValues,
    isHeld,
    situation: readSituation,
    pauseMenuOpen: () => IsPauseMenuActive(),
    readCamera,
    restoreCamera,
    showStep: (question, plan, position) => sendToPage(stepMessage(question, plan, position)),
    showWaiting: (plan, reason) => sendToPage(waitingMessage(plan, reason)),
    hidePage: () => sendToPage({ type: ToPage.Hide }),
    report: (question, kind, label, data) => reporter.report(question, kind, label, data),
  }
}
