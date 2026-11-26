import { describe, expect, it } from 'vitest'
import { fullBucket, takeToken, type BucketPolicy } from '../../../src/server/domain/rate-limit'

const POLICY: BucketPolicy = { capacity: 2, refillPerSecond: 1 }
const START_MS = 1000
const HALF_SECOND_MS = 500
const ONE_SECOND_MS = 1000

describe('takeToken', () => {
  it('allows up to the capacity, then refuses', () => {
    const first = takeToken(fullBucket(POLICY, START_MS), POLICY, START_MS)
    const second = takeToken(first.bucket, POLICY, START_MS)
    const third = takeToken(second.bucket, POLICY, START_MS)
    expect([first.allowed, second.allowed, third.allowed]).toEqual([true, true, false])
  })

  it('refills with time', () => {
    const empty = takeToken(takeToken(fullBucket(POLICY, START_MS), POLICY, START_MS).bucket, POLICY, START_MS).bucket
    expect(takeToken(empty, POLICY, START_MS + HALF_SECOND_MS).allowed).toBe(false)
    expect(takeToken(empty, POLICY, START_MS + ONE_SECOND_MS).allowed).toBe(true)
  })

  it('never stores more than the capacity', () => {
    const later = START_MS + ONE_SECOND_MS * POLICY.capacity * POLICY.capacity
    expect(takeToken(fullBucket(POLICY, START_MS), POLICY, later).bucket.tokens).toBe(POLICY.capacity - 1)
  })
})
