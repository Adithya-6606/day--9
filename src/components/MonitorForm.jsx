import { useEffect, useState } from 'react'
import { generateId } from '../lib/id'

const DEFAULT_INTERVAL_MS = 30000

export default function MonitorForm({ onSubmit, initial }) {
  const [form, setForm] = useState({
    name: '',
    url: '',
    method: 'GET',
    intervalMs: DEFAULT_INTERVAL_MS,
    timeoutMs: 12000,
    useProxy: true,
  })

  useEffect(() => {
    if (initial) setForm((f) => ({ ...f, ...initial }))
  }, [initial])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: name.endsWith('Ms') ? Number(value || 0) : value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = initial?.id ? { ...form, id: initial.id } : { ...form, id: generateId() }
    onSubmit?.(payload)
    if (!initial) {
      setForm({ name: '', url: '', method: 'GET', intervalMs: DEFAULT_INTERVAL_MS, timeoutMs: 12000, useProxy: true })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm mb-1">Name</label>
          <input className="input" name="name" value={form.name} onChange={handleChange} placeholder="My API" required />
        </div>
        <div>
          <label className="block text-sm mb-1">URL</label>
          <input className="input" name="url" type="url" value={form.url} onChange={handleChange} placeholder="https://api.example.com/health" required />
        </div>
        <div>
          <label className="block text-sm mb-1">Method</label>
          <select className="input" name="method" value={form.method} onChange={handleChange}>
            <option>GET</option>
            <option>HEAD</option>
          </select>
        </div>
        <div>
          <label className="block text-sm mb-1">Interval (ms)</label>
          <input className="input" name="intervalMs" type="number" min="1000" step="500" value={form.intervalMs} onChange={handleChange} />
        </div>
        <div>
          <label className="block text-sm mb-1">Timeout (ms)</label>
          <input className="input" name="timeoutMs" type="number" min="1000" step="500" value={form.timeoutMs} onChange={handleChange} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input id="useProxy" type="checkbox" className="h-4 w-4" name="useProxy" checked={!!form.useProxy} onChange={(e) => setForm((f) => ({ ...f, useProxy: e.target.checked }))} />
        <label htmlFor="useProxy" className="text-sm text-neutral-300">Use proxy to avoid CORS</label>
      </div>
      <div className="flex gap-2">
        <button className="btn btn-primary" type="submit">{initial ? 'Update' : 'Add monitor'}</button>
      </div>
    </form>
  )
}
