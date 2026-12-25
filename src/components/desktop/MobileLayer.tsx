'use client'

import { useEffect, useState } from 'react'

// On touch devices the desktop shows a fake cursor that follows your finger.
// (Portrait phones never get here: page.tsx gives them the phone UI instead.)
export default function MobileLayer() {
  return (
    <>
      <VirtualCursor />
    </>
  )
}

function isCoarse() {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
}

// A standard arrow cursor that tracks the last touch point.
function VirtualCursor() {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (!isCoarse()) return
    setPos({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
    const move = (e: TouchEvent) => {
      const t = e.touches[0] ?? e.changedTouches[0]
      if (t) setPos({ x: t.clientX, y: t.clientY })
    }
    document.addEventListener('touchstart', move, { passive: true })
    document.addEventListener('touchmove', move, { passive: true })
    return () => {
      document.removeEventListener('touchstart', move)
      document.removeEventListener('touchmove', move)
    }
  }, [])

  if (!pos) return null
  return (
    <div className="pointer-events-none fixed z-[10000]" style={{ left: pos.x, top: pos.y }}>
      <svg width="26" height="26" viewBox="0 0 28 28" style={{ transform: 'translate(-2px, -2px)' }}>
        <polygon
          points="3,2 3,21 8,16.5 11.5,24 14,23 10.5,15.5 17,15.5"
          fill="white"
          stroke="#111"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
