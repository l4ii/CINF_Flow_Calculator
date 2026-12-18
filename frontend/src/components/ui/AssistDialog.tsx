import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** 四个辅助计算窗共用：顶栏、上带公式、下带输入与结果，尺寸一致。 */
export function AssistDialog({
  open,
  onClose,
  darkMode,
  title,
  titleId,
  children,
}: {
  open: boolean
  onClose: () => void
  darkMode: boolean
  title: ReactNode
  titleId: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      data-overlay-root="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/45 p-4"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
        className={`flex h-[420px] w-[1040px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border shadow-card ${
          darkMode ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900'
        }`}
      >
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5 ${
            darkMode ? 'border-gray-700' : 'border-gray-200'
          }`}
        >
          <div id={titleId} className="min-w-0 text-sm font-semibold">
            {title}
          </div>
          <button
            type="button"
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium ${
              darkMode ? 'text-gray-200 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClose}
          >
            关闭
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden px-4 py-3">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
