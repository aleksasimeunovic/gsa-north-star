import {
  ArrowLeft, ArrowRight, BadgeCheck, Baby, Beef, Calendar, Check, CheckCircle2, ChevronDown, ChevronRight, Copy, Printer, CircleAlert, CircleHelp, Inbox, UserRound, CircleCheck,
  CircleX, CircleDot, Clock, FileText, FlaskConical, HandCoins, IdCard, Info, Landmark, ListChecks, LocateFixed, Magnet, Map, Minus, Trash2,
  PencilLine, PiggyBank, Plus, Receipt, Redo2, RotateCcw, Satellite, Save, Send, Slash, Sprout, Undo2, Upload, Wheat, X, type LucideIcon,
} from 'lucide-react'
import { useDensity } from './Density'

/**
 * Icons by meaning, not by picture, so the set can be swapped without touching components.
 * Always decorative: the meaning is said in text next to it.
 */
const ICONS = {
  // Status: an orange dot to answer, a clock while someone else checks, a cross to fix, a tick when done
  todo: CircleDot,
  waiting: Clock,
  complete: CheckCircle2,
  error: CircleX,
  warning: CircleAlert,
  info: Info,
  // Kinds of work
  change: Satellite,
  choice: ListChecks,
  same: BadgeCheck,
  // Answers and actions
  yes: CircleCheck,
  no: CircleX,
  check: Check,
  save: Save,
  now: ArrowRight,
  back: ArrowLeft,
  forward: ArrowRight,
  added: Plus,
  edit: PencilLine,
  removed: Minus,
  delete: Trash2,
  help: CircleHelp,
  undo: Undo2,
  redo: Redo2,
  reset: RotateCcw,
  snap: Magnet,
  straight: Slash,
  locate: LocateFixed,
  upload: Upload,
  expand: ChevronDown,
  farmer: UserRound,
  inbox: Inbox,
  disclose: ChevronRight,
  close: X,
  copy: Copy,
  print: Printer,
  prototype: FlaskConical,
  deadline: Calendar,
  // Parts of the application and what they're about
  details: IdCard,
  bank: Landmark,
  animals: Beef,
  pigs: PiggyBank,
  calvings: Baby,
  land: Wheat,
  meadow: Sprout,
  map: Map,
  measures: HandCoins,
  documents: FileText,
  receipt: Receipt,
  submit: Send,
} satisfies Record<string, LucideIcon>

export type IconName = keyof typeof ICONS

// Success and warning are filled, so they read as a state at a glance; the mark inside stays white.
const FILLED: Partial<Record<IconName, string>> = {
  complete: 'm8.5 12.5 2.5 2.5 4.5-5',
  // Readiness severities: a cross stops him, a mark asks him to look, an i is good to know.
  error: 'm9 9 6 6M15 9l-6 6',
  warning: 'M12 7.5v5.5M12 16.5h.01',
  info: 'M12 11v5.5M12 7.5h.01',
}

export function Icon({ name, size, className }: { name: IconName; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const density = useDensity()
  const px = { sm: 16, md: density === 'compact' ? 16 : 20, lg: 24 }[size ?? 'md']
  if (name === 'todo')
    return (
      <svg className={className} data-icon={name} width={px} height={px} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="6" fill="currentColor" />
      </svg>
    )
  const mark = FILLED[name]
  if (mark) {
    return (
      <svg className={className} data-icon={name} width={px} height={px} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <path d={mark} fill="none" stroke="#fff" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  const Svg = ICONS[name]
  return <Svg className={className} data-icon={name} width={px} height={px} strokeWidth={1.75} aria-hidden="true" focusable="false" />
}
