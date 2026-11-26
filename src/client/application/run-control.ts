export interface RunControl {
  begin(): boolean
  end(): void
  enterQuestion(): void
  stop(): void
  skip(): void
  takeSkip(): boolean
  isStopped(): boolean
}

export function createRunControl(): RunControl {
  let busy = false
  let stopped = false
  let skipRequested = false
  return {
    begin() {
      if (busy) return false
      busy = true
      stopped = false
      skipRequested = false
      return true
    },
    end() { busy = false },
    enterQuestion() { skipRequested = false },
    stop() { stopped = true },
    skip() { skipRequested = true },
    takeSkip() {
      const requested = skipRequested
      skipRequested = false
      return requested
    },
    isStopped() { return stopped },
  }
}
