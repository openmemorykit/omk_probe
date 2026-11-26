import { describe, expect, it } from 'vitest'
import { changedBindings } from '../../../src/client/domain/binding-diff'

const KEY_F1 = 't_F1'
const KEY_G = 't_G'
const PTT = 't_N'
const RADIAL = 'radial'
const PUSH_TO_TALK = 'pushToTalk'

describe('changedBindings', () => {
  it('reports everything the first time, then only what changed', () => {
    const first = { [RADIAL]: KEY_F1, [PUSH_TO_TALK]: PTT }
    expect(changedBindings({}, first)).toEqual([[RADIAL, KEY_F1], [PUSH_TO_TALK, PTT]])
    expect(changedBindings(first, first)).toEqual([])
    expect(changedBindings(first, { ...first, [RADIAL]: KEY_G })).toEqual([[RADIAL, KEY_G]])
  })
})
