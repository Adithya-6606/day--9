export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const randomSuffix = Math.random().toString(16).slice(2)
  return `${Date.now()}-${randomSuffix}`
}
