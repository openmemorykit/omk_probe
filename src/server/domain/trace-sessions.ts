import type { ValueOf } from '../../shared/value-of'

export interface TraceSessions {
  readonly defaultOn: boolean
  readonly overrides: Readonly<Record<string, boolean>>
}

export const TraceScopeKind = { Everyone: 'everyone', Player: 'player' } as const
export type TraceScopeKind = ValueOf<typeof TraceScopeKind>

export type TraceScope =
  | { readonly kind: typeof TraceScopeKind.Everyone }
  | { readonly kind: typeof TraceScopeKind.Player; readonly playerId: string }

export function createTraceSessions(defaultOn: boolean): TraceSessions {
  return { defaultOn, overrides: {} }
}

export function isTraced(sessions: TraceSessions, playerId: string): boolean {
  return sessions.overrides[playerId] ?? sessions.defaultOn
}

export function setTrace(sessions: TraceSessions, scope: TraceScope, on: boolean): TraceSessions {
  if (scope.kind === TraceScopeKind.Everyone) return { defaultOn: on, overrides: {} }
  return { ...sessions, overrides: { ...sessions.overrides, [scope.playerId]: on } }
}

export function forgetPlayer(sessions: TraceSessions, playerId: string): TraceSessions {
  const remaining = Object.fromEntries(Object.entries(sessions.overrides).filter(([id]) => id !== playerId))
  return { ...sessions, overrides: remaining }
}
