export function TodoFooter({ remaining, filter, onFilterChange, hasCompleted, onClearDone }) {
  return (
    <div className="footer">
      <span className="remaining">{remaining} item{remaining !== 1 ? 's' : ''} left</span>
      <div className="filters">
        {['all', 'active', 'done'].map(f => (
          <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`}
            onClick={() => onFilterChange(f)}>{f}</button>
        ))}
      </div>
      {hasCompleted && (
        <button className="clear-btn" onClick={onClearDone}>Clear completed</button>
      )}
    </div>
  )
}
