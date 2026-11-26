import { describe, expect, it } from 'vitest'
import { createTraceSessions, forgetPlayer, isTraced, setTrace, TraceScopeKind } from '../../../src/server/domain/trace-sessions'

const PLAYER = '3'
const OTHER = '4'

describe('trace sessions', () => {
  it('follows the default when nothing was set', () => {
    expect(isTraced(createTraceSessions(true), PLAYER)).toBe(true)
  })

  it('turns one player off without touching the others', () => {
    const sessions = setTrace(createTraceSessions(true), { kind: TraceScopeKind.Player, playerId: PLAYER }, false)
    expect([isTraced(sessions, PLAYER), isTraced(sessions, OTHER)]).toEqual([false, true])
  })

  it('resets every player when the scope is everyone', () => {
    const one = setTrace(createTraceSessions(false), { kind: TraceScopeKind.Player, playerId: PLAYER }, true)
    const everyone = setTrace(one, { kind: TraceScopeKind.Everyone }, false)
    expect(isTraced(everyone, PLAYER)).toBe(false)
  })

  it('forgets a player who left', () => {
    const one = setTrace(createTraceSessions(true), { kind: TraceScopeKind.Player, playerId: PLAYER }, false)
    expect(isTraced(forgetPlayer(one, PLAYER), PLAYER)).toBe(true)
  })
})
