import { MappedCommand } from '../../shared/vocabulary'

const KeyMapper = { Keyboard: 'keyboard', PadDigital: 'PAD_DIGITALBUTTON', PadDigitalAny: 'PAD_DIGITALBUTTONANY' } as const
const PadButton = { Select: 'SELECT_INDEX', DpadRight: 'LRIGHT_INDEX' } as const
const SECONDARY_PREFIX = '~!'

interface Binding {
  readonly mapper: string
  readonly key: string
}

export interface MappingSpec {
  readonly press: MappedCommand
  readonly release: MappedCommand
  readonly label: string
  readonly primary: Binding
  readonly secondary: Binding | null
}

export const PROBE_MAPPINGS: readonly MappingSpec[] = [
  { press: MappedCommand.RadialDown, release: MappedCommand.RadialUp, label: 'Sonde : radial', primary: { mapper: KeyMapper.Keyboard, key: 'F1' }, secondary: { mapper: KeyMapper.PadDigital, key: PadButton.Select } },
  { press: MappedCommand.InteractDown, release: MappedCommand.InteractUp, label: 'Sonde : interaction', primary: { mapper: KeyMapper.Keyboard, key: 'E' }, secondary: { mapper: KeyMapper.PadDigital, key: PadButton.DpadRight } },
  { press: MappedCommand.AnyDown, release: MappedCommand.AnyUp, label: 'Sonde : View (ANY)', primary: { mapper: KeyMapper.PadDigitalAny, key: PadButton.Select }, secondary: null },
  { press: MappedCommand.AnyRightDown, release: MappedCommand.AnyRightUp, label: 'Sonde : croix droite (ANY)', primary: { mapper: KeyMapper.PadDigitalAny, key: PadButton.DpadRight }, secondary: null },
]

export const PEER_MAPPINGS: readonly MappingSpec[] = [
  { press: MappedCommand.PeerKeyDown, release: MappedCommand.PeerKeyUp, label: 'Sonde B : touche liée', primary: { mapper: KeyMapper.Keyboard, key: 'K' }, secondary: null },
  { press: MappedCommand.PeerVoiceDown, release: MappedCommand.PeerVoiceUp, label: 'Sonde B : radio (remplaçant de pma-voice)', primary: { mapper: KeyMapper.Keyboard, key: 'LMENU' }, secondary: null },
]

export function registerMappings(specs: readonly MappingSpec[], onCommand: (command: MappedCommand) => void): void {
  specs.forEach((spec) => {
    RegisterCommand(spec.press, () => onCommand(spec.press), false)
    RegisterCommand(spec.release, () => onCommand(spec.release), false)
    RegisterKeyMapping(spec.press, spec.label, spec.primary.mapper, spec.primary.key)
    if (spec.secondary !== null) RegisterKeyMapping(SECONDARY_PREFIX + spec.press, spec.label, spec.secondary.mapper, spec.secondary.key)
  })
}
