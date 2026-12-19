import { Link } from "react-router-dom"

export default function ListBar({ query, setQuery, to, label, children }) {
  return (
    <div className="list-bar">
      <input
        className="finder"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Find in this list"
        placeholder="Find in this list"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {children}
      {to && <Link className="btn" to={to}>{label}</Link>}
    </div>
  )
}
