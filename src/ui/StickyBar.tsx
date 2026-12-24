import type { ReactNode } from 'react'
import { BAR_SLOT } from './MapStage'

/** Always in reach at the bottom of the screen: back on the left, where he stands in the middle, whether it is saved, forward on the right. */
export function StickyBar({ label, start, middle, status, end }: { label: string; start?: ReactNode; middle?: ReactNode; status?: ReactNode; end?: ReactNode }) {
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2 sm:flex-nowrap sm:gap-x-4 sm:py-3">
        {/* With no way forward (on the map), a phone keeps it to one row: back, then where he stands. */}
        <div className={end ? 'order-1 w-full min-w-0 sm:order-2 sm:w-auto sm:flex-1' : 'bar-stand order-2 min-w-0 flex-1'}>{middle}</div>
        {start && <div className={end ? 'order-2 sm:order-1' : 'bar-start order-1'}>{start}</div>}
        {/* On a phone, what he is doing on the map puts its action here (MapStage), in place of where he stands. */}
        {!end && <div id={BAR_SLOT} className="order-2 min-w-0 flex-1 empty:hidden [&_button]:w-full [&_button]:px-4" />}
        {/* A phone and a tablet say it in the progress row instead. */}
        {status && <div className="order-3 max-lg:hidden">{status}</div>}
        {end && <div className="order-3 flex-1 sm:flex-none [&_button]:w-full [&_button]:px-4 sm:[&_button]:w-auto sm:[&_button]:px-5">{end}</div>}
      </div>
    </nav>
  )
}
