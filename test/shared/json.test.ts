import { describe, expect, it } from 'vitest'
import { toJsonValue } from '../../src/shared/json'

const NESTED = { name: 'omk_probe_b', values: [1, true, null] }

describe('toJsonValue', () => {
  it('keeps plain data', () => {
    expect(toJsonValue(NESTED)).toEqual(NESTED)
  })

  it('turns what JSON cannot carry into null or drops it', () => {
    expect(toJsonValue(undefined)).toBeNull()
    expect(toJsonValue(() => undefined)).toBeNull()
    expect(toJsonValue({ call: () => undefined })).toEqual({})
  })

  it('survives a cycle', () => {
    const cyclic: Record<string, unknown> = {}
    cyclic.self = cyclic
    expect(toJsonValue(cyclic)).toBeNull()
  })
})
