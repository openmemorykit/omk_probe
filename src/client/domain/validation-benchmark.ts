import * as v from 'valibot'

export const PANEL_ROW_COUNT = 1000
export const VALIDATION_THRESHOLD_MS = 2
const LABEL_MAX_LENGTH = 64
export const BENCHMARK_SCOPE = 'schéma simplifié : lignes action, toggle et select (id, libellé, valeur), pas le contrat complet de la section 4.2'
const PANEL_ID = 'benchmark'
const PANEL_TITLE = 'Mesure de validation'

export const RowKind = { Action: 'action', Toggle: 'toggle', Select: 'select' } as const

export const PanelSchema = v.object({
  id: v.string(),
  title: v.pipe(v.string(), v.maxLength(LABEL_MAX_LENGTH)),
  rows: v.pipe(
    v.array(v.object({
      id: v.string(),
      label: v.pipe(v.string(), v.maxLength(LABEL_MAX_LENGTH)),
      kind: v.picklist(Object.values(RowKind)),
      value: v.optional(v.number()),
    })),
    v.maxLength(PANEL_ROW_COUNT),
  ),
})
export type Panel = v.InferOutput<typeof PanelSchema>

export type Measure = { readonly passes: number; readonly totalMs: number; readonly averageMs: number }

export function buildPanel(rowCount: number): Panel {
  const kinds = Object.values(RowKind)
  const rows = Array.from({ length: rowCount }, (_, index) => ({
    id: `row-${index}`,
    label: `Ligne ${index}`,
    kind: kinds[index % kinds.length] ?? RowKind.Action,
    value: index,
  }))
  return { id: PANEL_ID, title: PANEL_TITLE, rows }
}

export function measurePasses(passes: number, now: () => number, run: () => void): Measure {
  const startedAt = now()
  Array.from({ length: passes }).forEach(() => run())
  const totalMs = now() - startedAt
  return { passes, totalMs, averageMs: totalMs / passes }
}
