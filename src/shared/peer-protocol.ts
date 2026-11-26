import type { ValueOf } from './value-of'
import type { MappedCommand, ResourceName } from './vocabulary'

export const PeerEvent = {
  TakeFocus: 'omk_probe_b:takeFocus',
  ReleaseFocus: 'omk_probe_b:releaseFocus',
  FocusRead: 'omk_probe:peerFocusRead',
  PagePing: 'omk_probe_b:pagePing',
  PagePingResult: 'omk_probe:peerPageResult',
  TriggerInvoker: 'omk_probe_b:triggerInvoker',
  Invoker: 'omk_probe:invoker',
  RegisterExports: 'omk_probe_b:registerExports',
  ExportsRegistered: 'omk_probe:exportsRegistered',
  Hijack: 'omk_probe_c:hijack',
  HijackArmed: 'omk_probe:hijackArmed',
  Mapping: 'omk_probe:peerMapping',
} as const
export type PeerEvent = ValueOf<typeof PeerEvent>

export const InvokerVia = { Server: 'server', Peer: 'peer', Self: 'self' } as const
export type InvokerVia = ValueOf<typeof InvokerVia>

export const PeerExport = {
  Echo: 'probeEcho',
  EchoCold: 'probeEchoCold',
  Wait: 'probe_wait',
  Await: 'probe_await',
  Thread: 'probe_thread',
  State: 'probe_state',
} as const
export type PeerExport = ValueOf<typeof PeerExport>

export interface FocusReadPayload { readonly sender: ResourceName; readonly focused: boolean; readonly keepInput: boolean }
export interface MappingPayload { readonly command: MappedCommand }
export interface PagePingResultPayload { readonly ok: boolean; readonly status: number; readonly error: string }
export interface InvokerPayload { readonly via: InvokerVia }
export interface EchoResult { readonly echoedBy: string; readonly invoker: string; readonly payload: unknown }
