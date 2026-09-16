'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

type Difficulty = 'easy' | 'medium' | 'hard'

const CONFIGS: Record<Difficulty, { cols: number; rows: number; label: string }> = {
  easy:   { cols: 4, rows: 3, label: 'Easy (4×3)' },
  medium: { cols: 4, rows: 4, label: 'Medium (4×4)' },
  hard:   { cols: 6, rows: 4, label: 'Hard (6×4)' },
}

// Fun emoji card faces — enough for 12 pairs (hard mode)
const FACES = ['🎭', '🎪', '🎨', '🧩', '🎯', '🎲', '🌈', '⭐', '🔮', '🎸', '🍭', '🦋']

type CardState = {
  id: number
  face: string
  flipped: boolean
  matched: boolean
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function createCards(cols: number, rows: number): CardState[] {
  const total = cols * rows
  const pairsNeeded = total / 2
  const faces = shuffle(FACES).slice(0, pairsNeeded)
  const pairs = shuffle([...faces, ...faces])
  return pairs.map((face, i) => ({ id: i, face, flipped: false, matched: false }))
}

export default function PurblePairs() {
  const [diff, setDiff] = useState<Difficulty>('medium')
  const cfg = CONFIGS[diff]
  const [cards, setCards] = useState<CardState[]>(() => createCards(cfg.cols, cfg.rows))
  const [selected, setSelected] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [time, setTime] = useState(0)
  const [status, setStatus] = useState<'idle' | 'playing' | 'won'>('idle')
  const lockRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Timer
  useEffect(() => {
    if (status === 'playing') {
      timerRef.current = setInterval(() => setTime((t) => t + 1), 1000)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [status])

  const reset = useCallback((d?: Difficulty) => {
    const dd = d ?? diff
    const c = CONFIGS[dd]
    setCards(createCards(c.cols, c.rows))
    setSelected([])
    setMoves(0)
    setTime(0)
    setStatus('idle')
    lockRef.current = false
    if (d) setDiff(dd)
  }, [diff])

  const handleClick = (idx: number) => {
    if (lockRef.current) return
    const card = cards[idx]
    if (card.flipped || card.matched) return

    if (status === 'idle') setStatus('playing')

    const newSel = [...selected, idx]
    const nc = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : { ...c }))
    setCards(nc)
    setSelected(newSel)

    if (newSel.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = newSel
      if (nc[a].face === nc[b].face) {
        // Match!
        const matched = nc.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : { ...c }
        )
        setCards(matched)
        setSelected([])
        // Check win
        if (matched.every((c) => c.matched)) {
          setStatus('won')
        }
      } else {
        // No match — flip back after delay
        lockRef.current = true
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : { ...c }))
          )
          setSelected([])
          lockRef.current = false
        }, 800)
      }
    }
  }

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  const CARD_SIZE = diff === 'hard' ? 60 : 70

  return (
    <div className="flex flex-col items-center gap-3 p-4 select-none">
      {/* Difficulty tabs */}
      <div className="flex gap-1">
        {(Object.keys(CONFIGS) as Difficulty[]).map((d) => (
          <button
            key={d}
            onClick={() => reset(d)}
            className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
              diff === d
                ? 'bg-purple-500/30 border-purple-400/50 text-purple-300'
                : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
            }`}
          >
            {CONFIGS[d].label}
          </button>
        ))}
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-4 text-[12px] text-slate-400">
        <span>Moves: <span className="text-white font-semibold">{moves}</span></span>
        <span>Time: <span className="text-white font-semibold">{formatTime(time)}</span></span>
      </div>

      {/* Card grid */}
      <div
        className="inline-grid gap-2"
        style={{
          gridTemplateColumns: `repeat(${cfg.cols}, ${CARD_SIZE}px)`,
          gridTemplateRows: `repeat(${cfg.rows}, ${CARD_SIZE}px)`,
        }}
      >
        {cards.map((card, i) => {
          const show = card.flipped || card.matched
          return (
            <button
              key={card.id}
              onClick={() => handleClick(i)}
              className="relative rounded-lg border transition-all duration-300 grid place-items-center"
              style={{
                width: CARD_SIZE,
                height: CARD_SIZE,
                background: card.matched
                  ? 'rgba(52, 211, 153, 0.2)'
                  : show
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
                borderColor: card.matched
                  ? 'rgba(52, 211, 153, 0.4)'
                  : show
                  ? 'rgba(255, 255, 255, 0.15)'
                  : 'rgba(139, 92, 246, 0.4)',
                transform: show ? 'rotateY(0deg)' : 'rotateY(0deg)',
                cursor: card.matched ? 'default' : 'pointer',
                boxShadow: card.matched
                  ? '0 0 12px rgba(52, 211, 153, 0.2)'
                  : show
                  ? 'inset 0 1px 0 rgba(255,255,255,0.1)'
                  : '0 2px 8px rgba(99, 102, 241, 0.3), inset 0 1px 0 rgba(255,255,255,0.2)',
              }}
            >
              <span
                className="transition-all duration-300"
                style={{
                  fontSize: CARD_SIZE > 60 ? 28 : 22,
                  opacity: show ? 1 : 0,
                  transform: show ? 'scale(1)' : 'scale(0.5)',
                }}
              >
                {card.face}
              </span>
              {!show && (
                <span
                  className="absolute text-white/40"
                  style={{ fontSize: CARD_SIZE > 60 ? 20 : 16 }}
                >
                  ?
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Win message */}
      {status === 'won' && (
        <div className="text-center">
          <div className="text-emerald-400 text-[14px] font-semibold mb-1 animate-pulse">
            🎉 All pairs found!
          </div>
          <div className="text-[12px] text-slate-400 mb-2">
            {moves} moves in {formatTime(time)}
          </div>
          <button
            onClick={() => reset()}
            className="px-3 py-1 rounded text-[12px] bg-purple-600 hover:bg-purple-500 text-white transition-colors"
          >
            Play Again
          </button>
        </div>
      )}

      {/* New game button */}
      {status !== 'won' && status !== 'idle' && (
        <button
          onClick={() => reset()}
          className="px-3 py-1 rounded text-[11px] bg-white/10 hover:bg-white/15 text-slate-400 border border-white/10 transition-colors"
        >
          Restart
        </button>
      )}
    </div>
  )
}
