import { describe, expect, it } from 'vitest'
import { describeFeature, MISSING } from '../../../src/client/domain/feature-probe'

const FUNCTION_TYPE = 'function'
const ROOT = { Array: { prototype: { at: () => undefined } }, Intl: undefined }
const AT_PATH = ['Array', 'prototype', 'at']
const FIND_LAST_PATH = ['Array', 'prototype', 'findLast']
const PLURAL_RULES_PATH = ['Intl', 'PluralRules']

describe('describeFeature', () => {
  it('gives the type at the end of the path', () => {
    expect(describeFeature(ROOT, AT_PATH)).toBe(FUNCTION_TYPE)
  })

  it('says missing when a step of the path is absent', () => {
    expect(describeFeature(ROOT, FIND_LAST_PATH)).toBe(MISSING)
    expect(describeFeature(ROOT, PLURAL_RULES_PATH)).toBe(MISSING)
  })
})
