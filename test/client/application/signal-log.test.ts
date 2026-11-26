import { describe, expect, it } from 'vitest'
import { createSignalLog } from '../../../src/client/application/signal-log'
import { SignalSource } from '../../../src/shared/vocabulary'

const CAP = 2
const NAME = 'ready'
const FIRST_MS = 100
const SECOND_MS = 200
const THIRD_MS = 300

describe('signal log', () => {
  it('keeps the latest entries and filters by time', () => {
    const log = createSignalLog(CAP)
    ;[FIRST_MS, SECOND_MS, THIRD_MS].forEach((atMs) => log.add({ atMs, source: SignalSource.Page, name: NAME, data: null }))
    expect(log.since(0).map((entry) => entry.atMs)).toEqual([SECOND_MS, THIRD_MS])
    expect(log.since(THIRD_MS).map((entry) => entry.atMs)).toEqual([THIRD_MS])
  })
})
