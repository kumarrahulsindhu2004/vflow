import EmptyState from "./EmptyState.jsx"

const NUMERIC = ["Amount", "Price", "Fee"]

export default function Table({ headers, rows, render, empty = "No records for this business.", actionTo, actionLabel, icon }) {
  if (!rows.length) return <EmptyState text={empty} to={actionTo} label={actionLabel} icon={icon} />
  return (
    <table className="stack-table">
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header || "actions"} className={NUMERIC.includes(header) ? "num" : undefined}>
              {header || <span className="sr-only">Actions</span>}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{rows.map(render)}</tbody>
    </table>
  )
}
