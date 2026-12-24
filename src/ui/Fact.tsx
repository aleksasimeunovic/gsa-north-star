/** Plain questions, each with its plain answer: for a state he needs to understand at a glance. */
export function Answers({ items }: { items: [string, string][] }) {
  return (
    <div className="answers-box"><dl className="answers">
      {items.map(([q, a]) => (
        <div key={q} className="answers-row">
          <dt className="text-sm text-muted-foreground">{q}</dt>
          <dd className="font-medium">{a}</dd>
        </div>
      ))}
    </dl></div>
  )
}
