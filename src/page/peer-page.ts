import { PageCallback, ToPage, type ToPageMessage } from '../shared/page-protocol'
import { ResourceName } from '../shared/vocabulary'
import { JSON_HEADERS, postToSelf } from './nui-post'

const NO_STATUS = 0
const NO_ERROR = ''

async function pingProbe(): Promise<void> {
  try {
    const response = await fetch(`https://${ResourceName.Probe}/${PageCallback.PeerPing}`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ from: ResourceName.Peer }) })
    await postToSelf(PageCallback.FetchResult, { ok: response.ok, status: response.status, error: NO_ERROR })
  } catch (failure) {
    await postToSelf(PageCallback.FetchResult, { ok: false, status: NO_STATUS, error: String(failure) })
  }
}

window.addEventListener('message', (event: MessageEvent<ToPageMessage>) => {
  if (event.data.type === ToPage.PeerPing) void pingProbe()
})
