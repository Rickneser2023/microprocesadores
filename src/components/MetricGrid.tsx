interface MetricItem {
  label: string;
  value: string;
  hint?: string;
}

interface MetricGridProps {
  items: MetricItem[];
}

export function MetricGrid({ items }: MetricGridProps) {
  return (
    <div className="metric-grid">
      {items.map((item) => (
        <article className="metric" key={item.label}>
          <span className="metric__label">{item.label}</span>
          <strong className="metric__value">{item.value}</strong>
          {item.hint ? <span className="metric__hint">{item.hint}</span> : null}
        </article>
      ))}
    </div>
  );
}
