export default function StatusBadge({ status }) {
  const map = {
    up: { label: 'UP', cls: 'badge badge-up' },
    down: { label: 'DOWN', cls: 'badge badge-down' },
    unknown: { label: 'CHECKING', cls: 'badge badge-paused' },
  }
  const { label, cls } = map[status] || map.unknown
  return <span className={cls}>{label}</span>
}
