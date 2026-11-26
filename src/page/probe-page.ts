import { PageCallback, ToPage, type ToPageMessage } from '../shared/page-protocol'
import { PageKeyPhase } from '../shared/vocabulary'
import { postToSelf } from './nui-post'

const LOADS_KEY = 'omk_probe_loads'
const SUBMIT_CODES: readonly string[] = ['Enter', 'NumpadEnter']
const VISIBLE = 'visible'
const NO_LOAD_COUNT = 0

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector)
  if (found === null) throw new Error(`élément absent : ${selector}`)
  return found
}

const banner = element<HTMLDivElement>('#banner')
const title = element<HTMLDivElement>('#title')
const instruction = element<HTMLDivElement>('#instruction')
const field = element<HTMLInputElement>('#field')
let gamepadPolling = false
let pollGeneration = 0
let pressedButtons: readonly boolean[] = []

function show(heading: string, text: string, withField: boolean): void {
  title.textContent = heading
  instruction.textContent = text
  banner.classList.add(VISIBLE)
  field.classList.toggle(VISIBLE, withField)
  if (!withField) return
  field.value = ''
  field.focus()
}

function hide(): void {
  banner.classList.remove(VISIBLE)
  field.classList.remove(VISIBLE)
  gamepadPolling = false
}

function pollGamepad(generation: number): void {
  if (!gamepadPolling || generation !== pollGeneration) return
  const pad = navigator.getGamepads().find((candidate) => candidate !== null) ?? null
  const buttons = pad === null ? [] : pad.buttons.map((button) => button.pressed)
  buttons.forEach((pressed, index) => {
    if (pressed !== (pressedButtons[index] ?? false)) void postToSelf(PageCallback.GamepadButton, { index, pressed })
  })
  pressedButtons = buttons
  requestAnimationFrame(() => pollGamepad(generation))
}

function startGamepadPolling(enabled: boolean): void {
  gamepadPolling = enabled
  pollGeneration += 1
  pressedButtons = []
  const generation = pollGeneration
  if (enabled) requestAnimationFrame(() => pollGamepad(generation))
}

function handle(message: ToPageMessage): void {
  switch (message.type) {
    case ToPage.ShowStep:
      show(message.title, message.instruction, message.showField)
      return startGamepadPolling(message.pollGamepad)
    case ToPage.ShowWaiting: return show(message.title, message.instruction, false)
    case ToPage.Hide: return hide()
    case ToPage.Reload: return location.reload()
    case ToPage.PeerPing: return
  }
}

function countLoad(): number {
  try {
    const loads = Number(sessionStorage.getItem(LOADS_KEY) ?? NO_LOAD_COUNT) + 1
    sessionStorage.setItem(LOADS_KEY, String(loads))
    return loads
  } catch {
    return NO_LOAD_COUNT
  }
}

window.addEventListener('message', (event: MessageEvent<ToPageMessage>) => handle(event.data))
document.addEventListener('keydown', (event) => {
  if (event.repeat) return
  void postToSelf(PageCallback.Key, { phase: PageKeyPhase.Down, code: event.code })
  if (SUBMIT_CODES.includes(event.code) && field.classList.contains(VISIBLE)) void postToSelf(PageCallback.Submit, { length: field.value.length })
})
document.addEventListener('keyup', (event) => { void postToSelf(PageCallback.Key, { phase: PageKeyPhase.Up, code: event.code }) })
window.addEventListener('blur', () => { void postToSelf(PageCallback.WindowFocus, { focused: false }) })
window.addEventListener('focus', () => { void postToSelf(PageCallback.WindowFocus, { focused: true }) })
void postToSelf(PageCallback.Ready, { loads: countLoad() })
