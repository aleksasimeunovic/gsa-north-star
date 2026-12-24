import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { tasks } from '../copy/en'

/** 18 digits as the bank writes them: 3, 13, 2. */
export const formatAccount = (n: string) => {
  const d = n.replace(/\D/g, '')
  return d.length === 18 ? `${d.slice(0, 3)}-${d.slice(3, 16)}-${d.slice(16)}` : n
}

/** The dashes go in as he types, and digits past the eighteenth are left out. */
export const formatAccountInput = (typed: string) => {
  const d = typed.replace(/\D/g, '').slice(0, 18)
  return [d.slice(0, 3), d.slice(3, 16), d.slice(16)].filter(Boolean).join('-')
}

/** An account by its last four digits, the way he knows it, until he asks to see the whole number with the eye. */
export function Account({ number }: { number: string }) {
  const [shown, setShown] = useState(false)
  const digits = number.replace(/\D/g, '')
  const label = shown ? tasks.bank.hide : tasks.bank.show
  const Eyes = shown ? EyeOff : Eye
  return (
    <span className="inline-flex max-w-full items-center gap-x-[var(--gap-snug)] tabular-nums">
      <span className="min-w-0 break-words">{shown ? formatAccount(number) : tasks.bank.ending(digits)}</span>
      <button
        type="button"
        className="inline-flex size-9 flex-none items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-[var(--hover)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)] max-sm:size-11 [@media(pointer:coarse)]:size-11"
        aria-label={label}
        title={label}
        onClick={() => setShown(!shown)}
      >
        <Eyes size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </span>
  )
}
