export default function Toolbar({ isPaused, onTogglePause }) {
  return (
    <div className="flex items-center gap-3">
      <button className="btn btn-secondary" onClick={onTogglePause}>
        {isPaused ? 'Resume checks' : 'Pause checks'}
      </button>
    </div>
  )
}
