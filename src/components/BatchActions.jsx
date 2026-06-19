export function BatchActions({
  selectedCount, totalCount, allSelected,
  onSelectAll, onClearSelection, onBatchToggle, onBatchDelete,
}) {
  if (totalCount === 0) return null

  return (
    <div className="batch-bar">
      <label className="select-all-label">
        <input type="checkbox" checked={allSelected}
          onChange={() => allSelected ? onClearSelection() : onSelectAll()} />
        {selectedCount > 0 ? `${selectedCount} selected` : 'Select all'}
      </label>
      {selectedCount > 0 && (
        <>
          <button className="batch-btn" onClick={() => onBatchToggle(true)}>Mark done</button>
          <button className="batch-btn" onClick={() => onBatchToggle(false)}>Mark active</button>
          <button className="batch-btn danger" onClick={onBatchDelete}>Delete selected</button>
          <button className="batch-btn" onClick={onClearSelection}>Clear</button>
        </>
      )}
    </div>
  )
}
