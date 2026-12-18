import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

type Box = { top: number; left: number; width: number; maxHeight: number }

/**
 * 挂到 document.body 的短列表。按视口剩余空间向上或向下翻，避免被主栏 overflow 裁切。
 */
export function AnchoredMenu({
  open,
  anchorRef,
  children,
  maxHeight = 320,
}: {
  open: boolean
  anchorRef: RefObject<HTMLElement | null>
  children: ReactNode
  maxHeight?: number
}) {
  const [box, setBox] = useState<Box | null>(null)

  useLayoutEffect(() => {
    if (!open) {
      setBox(null)
      return
    }
    const update = () => {
      const anchor = anchorRef.current
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const gap = 6
      const spaceBelow = window.innerHeight - rect.bottom - gap - 8
      const spaceAbove = rect.top - gap - 8
      const openBelow = spaceBelow >= 160 || spaceBelow >= spaceAbove
      const available = Math.max(120, openBelow ? spaceBelow : spaceAbove)
      const height = Math.min(maxHeight, available)
      const width = Math.max(rect.width, 220)
      const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8))
      const top = openBelow ? rect.bottom + gap : Math.max(8, rect.top - gap - height)
      setBox({ top, left, width, maxHeight: height })
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, anchorRef, maxHeight])

  if (!open || !box || typeof document === 'undefined') return null

  return createPortal(
    <div
      data-overlay-root="true"
      style={{
        position: 'fixed',
        top: box.top,
        left: box.left,
        width: box.width,
        maxHeight: box.maxHeight,
        zIndex: 400,
      }}
      className="overflow-y-auto"
    >
      {children}
    </div>,
    document.body,
  )
}
