import EmptyState from "./EmptyState.jsx"

export default function Table({ headers, rows, render, empty = "No records for this business.", actionTo, actionLabel }) {
  if (!rows.length) return <EmptyState text={empty} to={actionTo} label={actionLabel} />
  return (
    <table className="stack-table">
      <thead>
        <tr>{headers.map((header) => <th key={header || "actions"}>{header}</th>)}</tr>
      </thead>
      <tbody>{rows.map(render)}</tbody>
    </table>
  )
}
