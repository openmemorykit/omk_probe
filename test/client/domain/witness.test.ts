import { describe, expect, it } from 'vitest'
import { answerFor, WITNESS_NO, WITNESS_YES } from '../../../src/client/domain/witness'
import { pageKeyDown } from '../../../src/questions/settings'
import { WitnessAnswer } from '../../../src/shared/vocabulary'

const VOICE_KEY = 'KeyN'

describe('witness answer', () => {
  it('reads Y as yes and U as no, on the key press seen by the page', () => {
    expect(WITNESS_YES).toBe(pageKeyDown('KeyY'))
    expect(WITNESS_NO).toBe(pageKeyDown('KeyU'))
    expect(answerFor(WITNESS_YES)).toBe(WitnessAnswer.Yes)
    expect(answerFor(WITNESS_NO)).toBe(WitnessAnswer.No)
  })

  it('ignores any other trigger, the voice key included', () => {
    expect(answerFor(pageKeyDown(VOICE_KEY))).toBeNull()
    expect(answerFor('d0:249')).toBeNull()
  })
})
