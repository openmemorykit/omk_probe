export interface TokenBucket {
  readonly tokens: number
  readonly updatedAtMs: number
}

export interface BucketPolicy {
  readonly capacity: number
  readonly refillPerSecond: number
}

export const REPORT_BUCKET: BucketPolicy = { capacity: 40, refillPerSecond: 20 }
const MS_PER_SECOND = 1000

export function fullBucket(policy: BucketPolicy, nowMs: number): TokenBucket {
  return { tokens: policy.capacity, updatedAtMs: nowMs }
}

export function takeToken(bucket: TokenBucket, policy: BucketPolicy, nowMs: number): { bucket: TokenBucket; allowed: boolean } {
  const elapsedSeconds = (nowMs - bucket.updatedAtMs) / MS_PER_SECOND
  const tokens = Math.min(policy.capacity, bucket.tokens + elapsedSeconds * policy.refillPerSecond)
  if (tokens < 1) return { bucket: { tokens, updatedAtMs: nowMs }, allowed: false }
  return { bucket: { tokens: tokens - 1, updatedAtMs: nowMs }, allowed: true }
}
