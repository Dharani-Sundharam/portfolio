'use client'

import { useState, useRef, useEffect } from 'react'

type Props = {
  url: string
  name: string
  fallbackMessage?: string
}

export default function IframeGame({ url, name, fallbackMessage }: Props) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // Set a timeout — if iframe hasn't loaded within 8s, assume it's blocked
    timerRef.current = setTimeout(() => {
      if (state === 'loading') setState('error')
    }, 8000)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [state])

  const handleLoad = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setState('loaded')
  }

  const handleError = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setState('error')
  }

  const openInTab = () => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  if (state === 'error') {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#11151c] text-slate-300 p-6">
        {/* Retro CRT scan-line effect */}
        <div className="relative">
          <div className="text-6xl mb-2">🕹️</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-semibold text-white mb-1">{name}</div>
          <div className="text-[13px] text-slate-400 max-w-xs leading-relaxed">
            {fallbackMessage || `This game can't be embedded due to browser security restrictions. Click below to launch it in a new tab.`}
          </div>
        </div>
        <button
          onClick={openInTab}
          className="px-5 py-2 rounded-lg text-[13px] font-semibold bg-gradient-to-b from-sky-500 to-sky-600 hover:from-sky-400 hover:to-sky-500 text-white shadow-lg shadow-sky-500/20 transition-all hover:scale-105 active:scale-95"
        >
          🚀 Launch {name}
        </button>
        <div className="text-[11px] text-slate-600 mt-1">Opens in a new browser tab</div>
      </div>
    )
  }

  return (
    <div className="absolute inset-0 bg-[#11151c] flex flex-col">
      {/* Loading overlay */}
      {state === 'loading' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#11151c]">
          <div className="text-4xl animate-bounce">🎮</div>
          <div className="text-[13px] text-slate-400">Loading {name}...</div>
          <div className="w-40 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-sky-500 rounded-full animate-[loading_2s_ease-in-out_infinite]" />
          </div>
          <button
            onClick={openInTab}
            className="mt-2 text-[11px] text-slate-500 hover:text-sky-400 underline transition-colors"
          >
            Not loading? Open in new tab
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-1 bg-black/30 border-b border-white/10 text-[11px] text-slate-400 shrink-0">
        <span>{name}</span>
        <button
          onClick={openInTab}
          className="px-2 py-0.5 rounded hover:bg-white/10 text-slate-500 hover:text-slate-300 transition-colors"
          title="Open in new tab"
        >
          ↗ New tab
        </button>
      </div>

      {/* Iframe */}
      <iframe
        ref={iframeRef}
        src={url}
        title={name}
        className="flex-1 w-full border-0"
        onLoad={handleLoad}
        onError={handleError}
        sandbox="allow-scripts allow-same-origin allow-popups"
        allow="gamepad; fullscreen"
      />

      <style jsx>{`
        @keyframes loading {
          0% { width: 0%; }
          50% { width: 80%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  )
}
