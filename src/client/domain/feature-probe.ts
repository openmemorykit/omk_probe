export const MISSING = 'missing'

function isObjectLike(value: unknown): value is object {
  return (typeof value === 'object' && value !== null) || typeof value === 'function'
}

export function describeFeature(root: unknown, path: readonly string[]): string {
  const target = path.reduce<unknown>((current, key) => (isObjectLike(current) ? Reflect.get(current, key) : undefined), root)
  return target === undefined ? MISSING : typeof target
}
