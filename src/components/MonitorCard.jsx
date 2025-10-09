import StatusBadge from './StatusBadge'

export default function MonitorCard({ monitor, onEdit, onDelete }) {
  return (
    <div className="card p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold truncate">{monitor.name}</h3>
            <StatusBadge status={monitor.status} />
          </div>
          <p className="text-sm text-neutral-400 truncate">{monitor.url}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => onEdit?.(monitor)}>Edit</button>
          <button className="btn bg-red-600 hover:bg-red-700" onClick={() => onDelete?.(monitor.id)}>Delete</button>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <Metric label="Method" value={monitor.method || 'GET'} />
        <Metric label="Interval" value={`${monitor.intervalMs ?? 0} ms`} />
        <Metric label="Last code" value={monitor.code ?? '—'} />
        <Metric label="Response" value={monitor.durationMs ? `${monitor.durationMs} ms` : '—'} />
      </div>
    </div>
  )
}

function Metric({ label, value }) {
  return (
    <div>
      <div className="text-neutral-400 text-xs">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  )
}
