import type { ReactNode } from 'react'

/** Where a question comes from: solid for a record, dashed amber for what the photo only suggests. Words say it too. */
export function EvidenceTag({ kind, children }: { kind: 'record' | 'suspect'; children: ReactNode }) {
  return <span className="evidence-tag" data-kind={kind}>{children}</span>
}
