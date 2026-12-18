import type { ReactNode } from 'react'
import type { ProgressSnapshot } from '../../utils/perceivedProgress'

export function CalcBusyLabel({
  active,
  progress,
  idle,
}: {
  active: boolean
  progress: ProgressSnapshot | null
  idle: ReactNode
}) {
  if (!active || !progress) return <>{idle}</>
  return (
    <span className="inline-flex min-w-[6.5rem] flex-col items-center gap-1 leading-none">
      <span>{progress.label}</span>
      <span className="h-0.5 w-full overflow-hidden rounded-full bg-white/30">
        <span className="block h-full bg-white" style={{ width: `${progress.pct}%` }} />
      </span>
    </span>
  )
}
