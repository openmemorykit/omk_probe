import { createRunControl } from './application/run-control'
import { createSignalLog } from './application/signal-log'
import { createStepRunner } from './application/step-runner'
import { wirePage, wirePeers, wireServer } from './infrastructure/client-wiring'
import { releaseFocus } from './infrastructure/native-actions'
import { removeVehicle } from './infrastructure/vehicle'
import { createNativePorts } from './infrastructure/native-ports'
import { createReporter } from './infrastructure/reporter'
import { NetEvent, ResourceName } from '../shared/vocabulary'

const GameEvent = { ResourceStop: 'onResourceStop' } as const

if (GetCurrentResourceName() !== ResourceName.Probe) {
  console.log(`[omk_probe] refus : la ressource doit s'appeler ${ResourceName.Probe}, les pages postent vers ce nom.`)
} else {
  const reporter = createReporter()
  const services = { reporter, signals: createSignalLog(), runner: createStepRunner(createNativePorts(reporter)), control: createRunControl() }
  wirePage(services)
  wirePeers(services)
  wireServer(services)
  on(GameEvent.ResourceStop, (resourceName: string) => {
    if (resourceName !== GetCurrentResourceName()) return
    releaseFocus()
    removeVehicle()
  })
  emitNet(NetEvent.Hello)
}
