export type BindingSnapshot = Readonly<Record<string, string>>

export function changedBindings(previous: BindingSnapshot, current: BindingSnapshot): [string, string][] {
  return Object.entries(current).filter(([key, value]) => previous[key] !== value)
}
