import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { GamepadButtonPayloadSchema, KeyPayloadSchema } from '../../src/shared/page-protocol'
import { PageKeyPhase } from '../../src/shared/vocabulary'

const KEY_CODE = 'KeyK'
const CODE_LIMIT = 32
const TOO_LONG = 'K'.repeat(CODE_LIMIT + 1)
const BUTTON = 3
const NEGATIVE_BUTTON = -1

describe('page payloads', () => {
  it('accepts a key and refuses an oversized code', () => {
    expect(v.is(KeyPayloadSchema, { phase: PageKeyPhase.Down, code: KEY_CODE })).toBe(true)
    expect(v.is(KeyPayloadSchema, { phase: PageKeyPhase.Down, code: TOO_LONG })).toBe(false)
  })

  it('accepts a gamepad button index and refuses a negative one', () => {
    expect(v.is(GamepadButtonPayloadSchema, { index: BUTTON, pressed: true })).toBe(true)
    expect(v.is(GamepadButtonPayloadSchema, { index: NEGATIVE_BUTTON, pressed: true })).toBe(false)
  })
})
