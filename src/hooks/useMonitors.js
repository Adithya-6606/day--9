import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { loadMonitors, saveMonitors } from '../lib/storage'

const DEFAULT_INTERVAL_MS = 30000

export function useMonitors() {
  const [monitors, setMonitors] = useState(() => {
    const existing = loadMonitors()
    if (existing.length > 0) return existing
    return [
      { id: 'gh', name: 'GitHub', url: 'https://github.com', method: 'GET', intervalMs: 30000, status: 'unknown' },
      { id: 'npm', name: 'npm Registry', url: 'https://registry.npmjs.org/', method: 'GET', intervalMs: 45000, status: 'unknown' },
    ]
  })

  const [isPaused, setIsPaused] = useState(false)

  const timersRef = useRef(new Map())

  useEffect(() => {
    saveMonitors(monitors)
  }, [monitors])

  useEffect(() => {
    if (isPaused) {
      timersRef.current.forEach((t) => clearTimeout(t))
      timersRef.current.clear()
      return
    }

    monitors.forEach((monitor) => {
      scheduleCheck(monitor)
    })

    return () => {
      timersRef.current.forEach((t) => clearTimeout(t))
      timersRef.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monitors, isPaused])

  const scheduleCheck = (monitor) => {
    const delay = Math.max(1000, monitor.intervalMs || DEFAULT_INTERVAL_MS)
    const timeoutId = setTimeout(async () => {
      await checkMonitor(monitor)
      scheduleCheck(monitor)
    }, delay)
    timersRef.current.set(monitor.id, timeoutId)
  }

  const checkMonitor = async (monitor) => {
    const startedAt = Date.now()
    try {
      const url = monitor.useProxy ? `/api/proxy?target=${encodeURIComponent(monitor.url)}` : monitor.url
      const response = await axios.request({ url, method: monitor.method || 'GET', timeout: monitor.timeoutMs || 12000 })
      const durationMs = Date.now() - startedAt
      updateStatus(monitor.id, {
        status: response.status >= 200 && response.status < 400 ? 'up' : 'down',
        code: response.status,
        durationMs,
        checkedAt: new Date().toISOString(),
      })
    } catch (error) {
      const durationMs = Date.now() - startedAt
      updateStatus(monitor.id, {
        status: 'down',
        code: error?.response?.status || 0,
        durationMs,
        checkedAt: new Date().toISOString(),
        error: error?.message,
      })
    }
  }

  const updateStatus = (id, statusUpdate) => {
    setMonitors((current) => current.map((m) => (m.id === id ? { ...m, ...statusUpdate } : m)))
  }

  const addMonitor = (monitor) => {
    setMonitors((current) => [...current, monitor])
  }

  const updateMonitor = (id, updates) => {
    setMonitors((current) => current.map((m) => (m.id === id ? { ...m, ...updates } : m)))
  }

  const removeMonitor = (id) => {
    setMonitors((current) => current.filter((m) => m.id !== id))
    const t = timersRef.current.get(id)
    if (t) clearTimeout(t)
    timersRef.current.delete(id)
  }

  const actions = useMemo(
    () => ({ addMonitor, updateMonitor, removeMonitor, setIsPaused }),
    []
  )

  return { monitors, actions, isPaused }
}
