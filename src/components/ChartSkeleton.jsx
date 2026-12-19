

export default function ChartSkeleton() {
  return (
    <section className="chart-row" role="status" aria-live="polite" aria-label="Loading charts">
      <article className="chart-card skeleton-card"><span className="skeleton" /><span className="skeleton tall" /></article>
      <article className="chart-card skeleton-card"><span className="skeleton" /><span className="skeleton tall" /></article>
    </section>
  )
}
