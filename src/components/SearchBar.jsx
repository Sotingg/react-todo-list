export function SearchBar({ value, onChange }) {
  return (
    <div className="search-bar">
      <input
        type="text"
        className="search-input"
        placeholder="Search tasks... (use #tag to filter by tag)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
