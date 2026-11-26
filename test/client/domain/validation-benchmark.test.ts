import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { BENCHMARK_SCOPE, buildPanel, measurePasses, PANEL_ROW_COUNT, PanelSchema, RowKind } from '../../../src/client/domain/validation-benchmark'

const PASSES = 200
const TOTAL_MS = 400

describe('validation benchmark', () => {
  it('builds a panel the schema accepts', () => {
    const panel = buildPanel(PANEL_ROW_COUNT)
    expect(panel.rows).toHaveLength(PANEL_ROW_COUNT)
    expect(v.safeParse(PanelSchema, panel).success).toBe(true)
  })

  it('averages the passes with the given clock', () => {
    const readings = [0, TOTAL_MS]
    let calls = 0
    const measure = measurePasses(PASSES, () => readings[calls++] ?? TOTAL_MS, () => undefined)
    expect(measure).toEqual({ passes: PASSES, totalMs: TOTAL_MS, averageMs: TOTAL_MS / PASSES })
  })

  it('describes the schema it really measures', () => {
    expect(BENCHMARK_SCOPE).toContain('section 4.2')
    Object.values(RowKind).forEach((kind) => expect(BENCHMARK_SCOPE).toContain(kind))
    expect(BENCHMARK_SCOPE).not.toMatch(/Link|4\.4/)
  })
})
