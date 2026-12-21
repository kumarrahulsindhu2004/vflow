export default function ChartSkeleton() {
  return (
    <section className="dash-row" role="status" aria-live="polite" aria-label="Loading charts">
      <article className="panel skeleton-card"><span className="skeleton" /><span className="skeleton tall" /></article>
      <article className="panel skeleton-card"><span className="skeleton" /><span className="skeleton tall" /></article>
    </section>
  )
}
