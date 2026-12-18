export type ProgressSnapshot = { label: string; pct: number }

const EASE_MS = 420
const HOLD_UNTIL_MS = 420
const FINISH_MS = 120

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

/**
 * 与真实任务并行：约 420ms 缓动到 90%。
 * 任务早于 320ms 结束时，把总停留补到约 420ms，再花 120ms 收到 100%。
 * 任务更慢时停在 90%，返回后不再额外空等。
 */
export function startPerceivedProgress(
  stages: string[],
  onProgress: (snap: ProgressSnapshot) => void,
) {
  const labels = stages.length > 0 ? stages : ['计算中']
  const start = performance.now()
  let raf = 0
  let stopped = false

  const paint = (now: number) => {
    const elapsed = now - start
    const t = Math.min(1, elapsed / EASE_MS)
    const eased = 1 - (1 - t) * (1 - t)
    const stageIndex = Math.min(labels.length - 1, Math.floor(t * labels.length * 0.999))
    onProgress({ label: labels[stageIndex], pct: eased * 90 })
  }

  const tick = (now: number) => {
    if (stopped) return
    paint(now)
    if (now - start < EASE_MS) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)

  return {
    async finish() {
      stopped = true
      cancelAnimationFrame(raf)
      const elapsed = performance.now() - start
      if (elapsed < 320) {
        const pad = Math.max(0, HOLD_UNTIL_MS - elapsed)
        onProgress({ label: labels[labels.length - 1], pct: 90 })
        if (pad > 0) await sleep(pad)
      } else if (elapsed < EASE_MS) {
        onProgress({ label: labels[labels.length - 1], pct: 90 })
      }
      const animStart = performance.now()
      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const p = Math.min(1, (now - animStart) / FINISH_MS)
          onProgress({ label: labels[labels.length - 1], pct: 90 + 10 * p })
          if (p < 1) requestAnimationFrame(step)
          else resolve()
        }
        requestAnimationFrame(step)
      })
    },
    cancel() {
      stopped = true
      cancelAnimationFrame(raf)
    },
  }
}

export async function runWithPerceivedProgress<T>(
  stages: string[],
  task: () => Promise<T> | T,
  onProgress: (snap: ProgressSnapshot) => void,
): Promise<T> {
  const handle = startPerceivedProgress(stages, onProgress)
  try {
    const result = await task()
    await handle.finish()
    return result
  } catch (error) {
    handle.cancel()
    throw error
  }
}
