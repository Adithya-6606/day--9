const MONITORS_KEY = 'uptime.monitors'
const SETTINGS_KEY = 'uptime.settings'

export function loadMonitors() {
  try {
    const raw = localStorage.getItem(MONITORS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
  } catch {
    return []
  }
}

export function saveMonitors(monitors) {
  try {
    localStorage.setItem(MONITORS_KEY, JSON.stringify(monitors))
  } catch {
    // ignore
  }
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // ignore
  }
}
