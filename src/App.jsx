import { useMemo, useState } from 'react'
import MonitorCard from './components/MonitorCard'
import MonitorForm from './components/MonitorForm'
import StatusBadge from './components/StatusBadge'
import { useMonitors } from './hooks/useMonitors'

export default function App() {
  const { monitors, actions, isPaused } = useMonitors()
  const [editing, setEditing] = useState(null)

  const upCount = useMemo(() => monitors.filter((m) => m.status === 'up').length, [monitors])
  const downCount = useMemo(() => monitors.filter((m) => m.status === 'down').length, [monitors])

  const handleSubmit = (payload) => {
    if (editing) {
      actions.updateMonitor(editing.id, payload)
      setEditing(null)
    } else {
      actions.addMonitor(payload)
    }
  }

  return (
    <div>
      <header className="border-b border-neutral-800 bg-neutral-950/70 sticky top-0 backdrop-blur z-10">
        <div className="container-max py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-brand-600 grid place-items-center font-bold">U</div>
            <div>
              <h1 className="font-semibold">Uptime Monitor</h1>
              <p className="text-xs text-neutral-400">Simple, professional health checks</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-sm text-neutral-400">Status:</span>
            <span className="flex gap-2">
              <StatusBadge status="up" />
              <span className="text-sm text-neutral-400">{upCount} up</span>
            </span>
            <span className="flex gap-2">
              <StatusBadge status="down" />
              <span className="text-sm text-neutral-400">{downCount} down</span>
            </span>
            <button
              className="btn btn-secondary"
              onClick={() => actions.setIsPaused(!isPaused)}
            >
              {isPaused ? 'Resume checks' : 'Pause checks'}
            </button>
          </div>
        </div>
      </header>

      <main className="container-max py-8 space-y-8">
        <section className="card p-6">
          <h2 className="font-semibold mb-4">{editing ? 'Edit monitor' : 'Add monitor'}</h2>
          <MonitorForm initial={editing || undefined} onSubmit={handleSubmit} />
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Monitors</h2>
            <div className="text-sm text-neutral-400">{monitors.length} total</div>
          </div>
          {monitors.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {monitors.map((m) => (
                <MonitorCard key={m.id} monitor={m} onEdit={setEditing} onDelete={actions.removeMonitor} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="container-max py-10 text-center text-neutral-500 text-sm">
        Built with React + Tailwind
      </footer>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="card p-12 text-center">
      <div className="mx-auto size-12 rounded-full bg-brand-600/20 text-brand-600 grid place-items-center">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-6"><path fillRule="evenodd" d="M4.5 6.75A2.25 2.25 0 0 1 6.75 4.5h3a2.25 2.25 0 0 1 2.25 2.25v3a2.25 2.25 0 0 1-2.25 2.25h-3A2.25 2.25 0 0 1 4.5 9.75v-3Zm0 7.5a2.25 2.25 0 0 1 2.25-2.25h3a2.25 2.25 0 0 1 2.25 2.25v3a2.25 2.25 0 0 1-2.25 2.25h-3A2.25 2.25 0 0 1 4.5 17.25v-3Zm7.5-7.5A2.25 2.25 0 0 1 14.25 4.5h3a2.25 2.25 0 0 1 2.25 2.25v3a2.25 2.25 0 0 1-2.25 2.25h-3a2.25 2.25 0 0 1-2.25-2.25v-3Zm0 7.5a2.25 2.25 0 0 1 2.25-2.25h3a2.25 2.25 0 0 1 2.25 2.25v3a2.25 2.25 0 0 1-2.25 2.25h-3a2.25 2.25 0 0 1-2.25-2.25v-3Z" clipRule="evenodd" /></svg>
      </div>
      <h3 className="mt-3 font-semibold">No monitors yet</h3>
      <p className="text-neutral-400 text-sm">Add your first endpoint above to begin monitoring.</p>
    </div>
  )
}
