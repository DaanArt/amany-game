/**
 * A random id for request idempotency. crypto.randomUUID only exists on secure
 * pages (https or localhost); getRandomValues also works over plain http on the LAN.
 */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
