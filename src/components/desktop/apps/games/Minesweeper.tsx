'use client'

import { useState, useCallback, useEffect, useRef } from 'react'

type Difficulty = 'beginner' | 'intermediate' | 'expert'
type Cell = { mine: boolean; revealed: boolean; flagged: boolean; adjacent: number }
type Status = 'idle' | 'playing' | 'won' | 'lost'

const CFGS: Record<Difficulty, { rows: number; cols: number; mines: number; label: string }> = {
  beginner:     { rows: 9,  cols: 9,  mines: 10, label: 'Beginner' },
  intermediate: { rows: 16, cols: 16, mines: 40, label: 'Intermediate' },
  expert:       { rows: 16, cols: 30, mines: 99, label: 'Expert' },
}

const NUM_COLOR: Record<number, string> = {
  1: '#0000ff', 2: '#008000', 3: '#ff0000', 4: '#000080',
  5: '#800000', 6: '#008080', 7: '#000000', 8: '#808080',
}

function makeBoard(rows: number, cols: number, mines: number, safeR: number, safeC: number): Cell[][] {
  const b: Cell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 }))
  )
  let placed = 0
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows)
    const c = Math.floor(Math.random() * cols)
    if (b[r][c].mine || (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)) continue
    b[r][c].mine = true
    placed++
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (b[r][c].mine) continue
      let n = 0
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && b[nr][nc].mine) n++
        }
      b[r][c].adjacent = n
    }
  }
  return b
}

function emptyBoard(rows: number, cols: number): Cell[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 }))
  )
}

export default function Minesweeper() {
  const [diff, setDiff] = useState<Difficulty>('beginner')
  const cfg = CFGS[diff]
  const [board, setBoard] = useState<Cell[][]>(() => emptyBoard(cfg.rows, cfg.cols))
  const [status, setStatus] = useState<Status>('idle')
  const [time, setTime] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [flagMode, setFlagMode] = useState(false)

  const flagCount = board.flat().filter((c) => c.flagged).length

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
    const c = CFGS[dd]
    setBoard(emptyBoard(c.rows, c.cols))
    setStatus('idle')
    setTime(0)
    setFlagMode(false)
    if (d) setDiff(dd)
  }, [diff])

  const flood = (b: Cell[][], r: number, c: number, rows: number, cols: number) => {
    const stack: [number, number][] = [[r, c]]
    while (stack.length) {
      const [cr, cc] = stack.pop()!
      if (cr < 0 || cr >= rows || cc < 0 || cc >= cols) continue
      const cell = b[cr][cc]
      if (cell.revealed || cell.mine || cell.flagged) continue
      cell.revealed = true
      if (cell.adjacent === 0) {
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++)
            if (dr !== 0 || dc !== 0) stack.push([cr + dr, cc + dc])
      }
    }
  }

  const checkWin = (b: Cell[][]): boolean => {
    return b.every((row) => row.every((cell) => cell.mine || cell.revealed))
  }

  const handleClick = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return
    const cell = board[r][c]

    if (flagMode || cell.flagged) {
      // toggle flag
      if (cell.revealed) return
      const nb = board.map((row) => row.map((c) => ({ ...c })))
      nb[r][c].flagged = !nb[r][c].flagged
      setBoard(nb)
      return
    }

    if (cell.revealed) return

    // First click: generate board with safe zone
    if (status === 'idle') {
      const nb = makeBoard(cfg.rows, cfg.cols, cfg.mines, r, c)
      flood(nb, r, c, cfg.rows, cfg.cols)
      setBoard(nb)
      setStatus('playing')
      if (checkWin(nb)) setStatus('won')
      return
    }

    // Normal click
    const nb = board.map((row) => row.map((c) => ({ ...c })))
    if (nb[r][c].mine) {
      // Reveal all mines
      nb.forEach((row) => row.forEach((cell) => { if (cell.mine) cell.revealed = true }))
      setBoard(nb)
      setStatus('lost')
      return
    }

    flood(nb, r, c, cfg.rows, cfg.cols)
    setBoard(nb)
    if (checkWin(nb)) setStatus('won')
  }

  const handleRightClick = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault()
    if (status === 'won' || status === 'lost') return
    const cell = board[r][c]
    if (cell.revealed) return
    const nb = board.map((row) => row.map((c) => ({ ...c })))
    nb[r][c].flagged = !nb[r][c].flagged
    setBoard(nb)
    if (status === 'idle') setStatus('playing')
  }

  const face = status === 'won' ? '😎' : status === 'lost' ? '💀' : '🙂'
  const CELL_SIZE = diff === 'expert' ? 18 : 22

  return (
    <div className="flex flex-col items-center gap-2 p-3 select-none">
      {/* Difficulty tabs */}
      <div className="flex gap-1">
        {(Object.keys(CFGS) as Difficulty[]).map((d) => (
          <button
            key={d}
            onClick={() => reset(d)}
            className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
              diff === d
                ? 'bg-sky-500/30 border-sky-400/50 text-sky-300'
                : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
            }`}
          >
            {CFGS[d].label}
          </button>
        ))}
      </div>

      {/* Header: mine count, face, timer */}
      <div className="flex items-center gap-3">
        <div
          className="font-mono text-[14px] text-red-400 bg-black/60 px-2 py-0.5 rounded min-w-[40px] text-center"
          style={{ fontFamily: 'monospace' }}
        >
          {String(Math.max(0, cfg.mines - flagCount)).padStart(3, '0')}
        </div>
        <button
          onClick={() => reset()}
          className="text-xl hover:scale-110 transition-transform active:scale-95"
          title="New game"
        >
          {face}
        </button>
        <div
          className="font-mono text-[14px] text-red-400 bg-black/60 px-2 py-0.5 rounded min-w-[40px] text-center"
          style={{ fontFamily: 'monospace' }}
        >
          {String(Math.min(time, 999)).padStart(3, '0')}
        </div>
      </div>

      {/* Flag mode toggle (mobile-friendly) */}
      <button
        onClick={() => setFlagMode((f) => !f)}
        className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
          flagMode
            ? 'bg-amber-500/30 border-amber-400/50 text-amber-300'
            : 'bg-white/5 border-white/10 text-slate-500 hover:bg-white/10'
        }`}
      >
        {flagMode ? '🚩 Flag Mode ON' : '🚩 Flag Mode'}
      </button>

      {/* Grid */}
      <div
        className="inline-grid border border-slate-600 bg-[#c0c0c0] rounded-sm"
        style={{
          gridTemplateColumns: `repeat(${cfg.cols}, ${CELL_SIZE}px)`,
          gridTemplateRows: `repeat(${cfg.rows}, ${CELL_SIZE}px)`,
        }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const revealed = cell.revealed
            const isMine = cell.mine && revealed
            const isFlag = cell.flagged
            const wrongFlag = status === 'lost' && cell.flagged && !cell.mine

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleClick(r, c)}
                onContextMenu={(e) => handleRightClick(e, r, c)}
                className="border-0 p-0 text-center font-bold leading-none transition-colors"
                style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  fontSize: CELL_SIZE > 20 ? 13 : 11,
                  background: isMine
                    ? '#ff4444'
                    : wrongFlag
                    ? '#ff8888'
                    : revealed
                    ? '#bdbdbd'
                    : '#d4d4d4',
                  boxShadow: revealed
                    ? 'inset 0 0 0 0.5px #999'
                    : 'inset -1px -1px 0 #808080, inset 1px 1px 0 #fff, inset -2px -2px 0 #a0a0a0, inset 2px 2px 0 #e8e8e8',
                  color: cell.adjacent ? NUM_COLOR[cell.adjacent] : 'transparent',
                  cursor: status === 'won' || status === 'lost' ? 'default' : 'pointer',
                }}
              >
                {isFlag
                  ? '🚩'
                  : isMine
                  ? '💣'
                  : wrongFlag
                  ? '❌'
                  : revealed && cell.adjacent > 0
                  ? cell.adjacent
                  : ''}
              </button>
            )
          })
        )}
      </div>

      {/* Status message */}
      {status === 'won' && (
        <div className="text-emerald-400 text-[13px] font-semibold animate-pulse">
          🎉 You cleared the field!
        </div>
      )}
      {status === 'lost' && (
        <div className="text-red-400 text-[13px] font-semibold">
          💥 BOOM! Click 🙂 to try again.
        </div>
      )}
    </div>
  )
}
