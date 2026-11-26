import { changedBindings, type BindingSnapshot } from '../domain/binding-diff'
import { Control, ControlGroup } from '../../shared/controls'
import type { JsonObject, JsonValue } from '../../shared/json'
import { ToPage } from '../../shared/page-protocol'
import { MappedCommand } from '../../shared/vocabulary'
import { sendToPage } from '../infrastructure/page-bridge'
import { wait } from '../infrastructure/wait'
import type { CheckDeps } from './check-deps'

const POLL_MS = 250
const DURATION_MS = 180_000
const CHANGE_CAP = 120
const COMMAND_FLAG = 0x80000000
const TITLE = 'S7 · réassignation'
const INSTRUCTION = 'Ouvre Paramètres > Raccourcis clavier > FiveM et réassigne « Sonde : radial » à G, puis à Flèche haut, puis au clic molette, puis de nouveau à F1. Tu as 3 minutes.'

const commandHash = (command: string): number => GetHashKey(command) | COMMAND_FLAG
const button = (control: number): string => GetControlInstructionalButton(ControlGroup.Player, control, true)

const READERS: Readonly<Record<string, () => string>> = {
  radialSigned: () => button(commandHash(MappedCommand.RadialDown)),
  radialUnsigned: () => button(commandHash(MappedCommand.RadialDown) >>> 0),
  interact: () => button(commandHash(MappedCommand.InteractDown)),
  pushToTalk: () => button(Control.PushToTalk),
  context: () => button(Control.Context),
}

function snapshot(): BindingSnapshot {
  return Object.fromEntries(Object.entries(READERS).map(([key, read]) => [key, read()]))
}

export async function checkBindings(deps: CheckDeps): Promise<JsonObject> {
  sendToPage({ type: ToPage.ShowStep, title: TITLE, instruction: INSTRUCTION, showField: false, pollGamepad: false })
  const startedAt = deps.now()
  let previous: BindingSnapshot = {}
  let changes: readonly JsonValue[] = []
  while (deps.now() - startedAt < DURATION_MS && !deps.control.isStopped() && !deps.control.takeSkip()) {
    const current = snapshot()
    changes = [...changes, ...changedBindings(previous, current).map(([key, value]) => [deps.now() - startedAt, key, value])]
    previous = current
    await wait(POLL_MS)
  }
  sendToPage({ type: ToPage.Hide })
  return { changes: changes.slice(0, CHANGE_CAP), dropped: Math.max(0, changes.length - CHANGE_CAP), final: previous }
}
