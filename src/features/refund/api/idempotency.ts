/**
 * Hands out one key per distinct request. Sending the same refund again, for example after a
 * timeout, reuses the key, so the backend can answer with the first result instead of paying twice.
 * Changing anything about the refund gives a new key.
 */
export type KeySource = (request: unknown) => string

export function createKeySource(newKey = () => crypto.randomUUID() as string): KeySource {
  let last: { request: string; key: string } | null = null

  return (request) => {
    const body = JSON.stringify(request)
    if (last?.request !== body) last = { request: body, key: newKey() }
    return last.key
  }
}
