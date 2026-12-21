import { FiSearch, FiX } from "react-icons/fi"

export function SearchField({ value, onChange, placeholder = "Search", label }) {
  return (
    <div className="search">
      <FiSearch className="search-ico" aria-hidden="true" />
      <input
        className="finder"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label || placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button className="search-clear" type="button" aria-label="Clear search" onClick={() => onChange("")}>
          <FiX aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function Segmented({ items, value, onChange, label }) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id || "all"}
          className={`chip${value === item.id ? " on" : ""}`}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {item.count != null && <span className="chip-count">{item.count}</span>}
        </button>
      ))}
    </div>
  )
}

export default function ListBar({ query, setQuery, placeholder, children }) {
  return (
    <div className="list-bar">
      <SearchField value={query} onChange={setQuery} placeholder={placeholder} />
      {children}
    </div>
  )
}
