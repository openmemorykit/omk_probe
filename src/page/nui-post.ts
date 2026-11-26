export const JSON_HEADERS = { 'Content-Type': 'application/json; charset=UTF-8' }

export function postToSelf(callback: string, body: unknown): Promise<Response | null> {
  return fetch(`https://${GetParentResourceName()}/${callback}`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) }).catch(() => null)
}
