'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppIcon } from '@/components/desktop/TaskbarSystem'

const TASKBAR_H = 48 // px, matches the taskbar height (h-12)

type Props = {
  title: string
  iconSrc: string
  z: number
  focused: boolean
  minimized: boolean
  initialMaximized?: boolean
  initial: { x: number; y: number; w: number; h: number }
  onFocus: () => void
  onClose: () => void
  onMinimize: () => void
  children?: ReactNode
}

// Window chrome comes from 7.css (.window / .title-bar / .title-bar-controls /
// .window-body). We supply the behaviour: drag by the title bar, resize from the
// corner, maximize/restore, minimize to the taskbar, focus to front.
export default function Window({
  title,
  iconSrc,
  z,
  focused,
  minimized,
  initialMaximized,
  initial,
  onFocus,
  onClose,
  onMinimize,
  children,
}: Props) {
  const [pos, setPos] = useState({ x: initial.x, y: initial.y })
  const [size, setSize] = useState({ w: initial.w, h: initial.h })
  const [maximized, setMaximized] = useState(initialMaximized ?? false)
  const [closing, setClosing] = useState(false)
  const [loading, setLoading] = useState(true) // brief Win7 "app starting" state

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 850)
    return () => clearTimeout(t)
  }, [])

  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; w: number } | null>(null)
  const resizeRef = useRef<{ sx: number; sy: number; ow: number; oh: number } | null>(null)

  // ── Dragging ──
  const onDragMove = useCallback((e: PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    // Keep part of the title bar reachable so a window can't be lost off-screen.
    const maxX = window.innerWidth - 80
    const maxY = window.innerHeight - TASKBAR_H - 32
    setPos({
      x: Math.min(maxX, Math.max(80 - d.w, d.ox + (e.clientX - d.sx))),
      y: Math.min(maxY, Math.max(0, d.oy + (e.clientY - d.sy))),
    })
  }, [])
  const onDragEnd = useCallback(() => {
    dragRef.current = null
    window.removeEventListener('pointermove', onDragMove)
    window.removeEventListener('pointerup', onDragEnd)
  }, [onDragMove])
  const startDrag = (e: React.PointerEvent) => {
    if (maximized) return
    onFocus()
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, w: size.w }
    window.addEventListener('pointermove', onDragMove)
    window.addEventListener('pointerup', onDragEnd)
  }

  // ── Resizing ──
  const onResizeMove = useCallback((e: PointerEvent) => {
    const r = resizeRef.current
    if (!r) return
    setSize({
      w: Math.max(260, r.ow + (e.clientX - r.sx)),
      h: Math.max(120, r.oh + (e.clientY - r.sy)),
    })
  }, [])
  const onResizeEnd = useCallback(() => {
    resizeRef.current = null
    window.removeEventListener('pointermove', onResizeMove)
    window.removeEventListener('pointerup', onResizeEnd)
  }, [onResizeMove])
  const startResize = (e: React.PointerEvent) => {
    e.stopPropagation()
    onFocus()
    resizeRef.current = { sx: e.clientX, sy: e.clientY, ow: size.w, oh: size.h }
    window.addEventListener('pointermove', onResizeMove)
    window.addEventListener('pointerup', onResizeEnd)
  }

  useEffect(() => () => {
    window.removeEventListener('pointermove', onDragMove)
    window.removeEventListener('pointerup', onDragEnd)
    window.removeEventListener('pointermove', onResizeMove)
    window.removeEventListener('pointerup', onResizeEnd)
  }, [onDragMove, onDragEnd, onResizeMove, onResizeEnd])

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 140)
  }

  const frameStyle: React.CSSProperties = maximized
    ? { top: 0, left: 0, width: '100vw', height: `calc(100vh - ${TASKBAR_H}px)`, zIndex: z }
    : { top: pos.y, left: pos.x, width: size.w, zIndex: z }

  const bodyHeight = maximized ? `calc(100vh - ${TASKBAR_H}px - 42px)` : size.h

  return (
    <div
      onMouseDown={onFocus}
      style={{ position: 'absolute', ...frameStyle, display: minimized ? 'none' : 'block' }}
      className={`window ${maximized ? '!rounded-none' : ''}
                  ${focused ? 'active shadow-[0_8px_40px_rgba(0,0,0,0.5),0_0_0_1px_rgba(56,189,248,0.15)]' : 'shadow-[0_4px_20px_rgba(0,0,0,0.35)]'}
                  ${loading ? 'win7-cursor-busy' : ''}
                  ${closing ? 'animate-win-pop-out' : 'animate-win-pop-in'}`}
    >
      {/* Title bar */}
      <div
        className={`title-bar touch-none ${focused ? 'aero-title' : 'aero-title-inactive'}`}
        onPointerDown={startDrag}
        onDoubleClick={() => setMaximized((v) => !v)}
      >
        <div className="title-bar-text flex items-center gap-1.5">
          <AppIcon src={iconSrc} className="w-4 h-4 shrink-0" />
          <span className="truncate">{title}</span>
        </div>
        <div className="title-bar-controls" onPointerDown={(e) => e.stopPropagation()}>
          <button aria-label="Minimize" onClick={onMinimize} />
          <button aria-label={maximized ? 'Restore' : 'Maximize'} onClick={() => setMaximized((v) => !v)} />
          <button aria-label="Close" onClick={handleClose} />
        </div>
      </div>

      {/* Glass shine overlay on title bar */}
      {focused && (
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-white/40 to-transparent animate-glass-shine" />
      )}

      {/* Body */}
      <div className="window-body has-space overflow-auto relative" style={{ height: bodyHeight }}>
        {loading ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-3 text-slate-500">
            <div className="relative w-10 h-10">
              <span className="loader animate absolute inset-0" aria-label="Loading" />
            </div>
            <span className="text-[12px] font-win7 animate-win-load-pulse">Starting application...</span>
          </div>
        ) : (
          children
        )}
      </div>

      {/* Resize handle */}
      {!maximized && (
        <div
          onPointerDown={startResize}
          className="absolute right-0 bottom-0 w-6 h-6 cursor-se-resize z-10 touch-none
                     before:absolute before:right-1 before:bottom-1
                     before:w-3 before:h-3
                     before:border-r-2 before:border-b-2
                     before:border-slate-400/60 before:rounded-sm"
          aria-label="Resize"
        />
      )}
    </div>
  )
}
