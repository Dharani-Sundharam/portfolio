'use client'

import { useState, useCallback } from 'react'

// ── Card types ──────────────────────────────────────────────
type Suit = 'S' | 'H' | 'D' | 'C'
type Card = { suit: Suit; rank: number; faceUp: boolean }

type Source =
  | { type: 'waste' }
  | { type: 'tableau'; col: number; cardIdx: number }

type GameState = {
  stock: Card[]
  waste: Card[]
  tableau: Card[][] // 7 columns
  foundation: Card[][] // 4 piles (one per suit, order: S H D C)
  selected: Source | null
  moves: number
  won: boolean
}

// ── Helpers ──────────────────────────────────────────────────
const SUITS: Suit[] = ['S', 'H', 'D', 'C']
const SUIT_SYM: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' }
const RANK_SYM: Record<number, string> = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7',
  8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K',
}
const isRed = (s: Suit) => s === 'H' || s === 'D'

function newDeck(): Card[] {
  const cards: Card[] = []
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      cards.push({ suit, rank, faceUp: false })
    }
  }
  // Shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

function deal(): GameState {
  const deck = newDeck()
  const tableau: Card[][] = Array.from({ length: 7 }, () => [])
  let idx = 0
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = { ...deck[idx++] }
      card.faceUp = row === col
      tableau[col].push(card)
    }
  }
  const stock = deck.slice(idx).map((c) => ({ ...c, faceUp: false }))
  return {
    stock,
    waste: [],
    tableau,
    foundation: [[], [], [], []],
    selected: null,
    moves: 0,
    won: false,
  }
}

function canPlaceOnTableau(card: Card, targetCol: Card[]): boolean {
  if (targetCol.length === 0) return card.rank === 13 // Kings on empty
  const top = targetCol[targetCol.length - 1]
  if (!top.faceUp) return false
  return isRed(card.suit) !== isRed(top.suit) && card.rank === top.rank - 1
}

function canPlaceOnFoundation(card: Card, pile: Card[]): boolean {
  if (pile.length === 0) return card.rank === 1 // Aces start foundations
  const top = pile[pile.length - 1]
  return card.suit === top.suit && card.rank === top.rank + 1
}

function autoFlipTableau(tableau: Card[][]): Card[][] {
  return tableau.map((col) => {
    if (col.length === 0) return col
    const last = col[col.length - 1]
    if (!last.faceUp) {
      const nc = [...col]
      nc[nc.length - 1] = { ...last, faceUp: true }
      return nc
    }
    return col
  })
}

// ── Component ────────────────────────────────────────────────
export default function Solitaire() {
  const [game, setGame] = useState<GameState>(() => deal())

  const { stock, waste, tableau, foundation, selected, moves, won } = game

  const update = (partial: Partial<GameState>) =>
    setGame((g) => ({ ...g, ...partial }))

  const newGame = useCallback(() => setGame(deal()), [])

  // Get the card(s) being moved from the selected source
  const getSelectedCards = (): Card[] | null => {
    if (!selected) return null
    if (selected.type === 'waste') {
      return waste.length ? [waste[waste.length - 1]] : null
    }
    const col = tableau[selected.col]
    return col.slice(selected.cardIdx)
  }

  // ── Draw from stock ──
  const drawStock = () => {
    if (stock.length === 0) {
      // Reset stock from waste
      update({
        stock: waste.map((c) => ({ ...c, faceUp: false })).reverse(),
        waste: [],
        selected: null,
        moves: moves + 1,
      })
    } else {
      const ns = [...stock]
      const card = { ...ns.pop()!, faceUp: true }
      update({
        stock: ns,
        waste: [...waste, card],
        selected: null,
        moves: moves + 1,
      })
    }
  }

  // ── Select / move logic ──
  const selectWaste = () => {
    if (waste.length === 0) return
    if (selected?.type === 'waste') {
      // Deselect
      update({ selected: null })
      return
    }
    update({ selected: { type: 'waste' } })
  }

  const selectTableau = (col: number, cardIdx: number) => {
    const card = tableau[col][cardIdx]
    if (!card.faceUp) return

    // If same card selected, deselect
    if (selected?.type === 'tableau' && selected.col === col && selected.cardIdx === cardIdx) {
      update({ selected: null })
      return
    }

    // If something is selected, try to move it here
    if (selected) {
      const movingCards = getSelectedCards()
      if (!movingCards || movingCards.length === 0) {
        update({ selected: null })
        return
      }

      // Check if we can place on this column
      if (canPlaceOnTableau(movingCards[0], tableau[col])) {
        executeMove(col)
        return
      }
    }

    // Select this card (and everything below it)
    update({ selected: { type: 'tableau', col, cardIdx } })
  }

  const clickEmptyTableau = (col: number) => {
    if (!selected) return
    const movingCards = getSelectedCards()
    if (!movingCards || movingCards.length === 0) {
      update({ selected: null })
      return
    }
    if (canPlaceOnTableau(movingCards[0], [])) {
      executeMove(col)
    }
  }

  const clickFoundation = (pileIdx: number) => {
    if (!selected) return
    const movingCards = getSelectedCards()
    if (!movingCards || movingCards.length !== 1) {
      update({ selected: null })
      return
    }
    const card = movingCards[0]
    if (canPlaceOnFoundation(card, foundation[pileIdx])) {
      const nf = foundation.map((p, i) => (i === pileIdx ? [...p, card] : [...p]))
      let nt: Card[][]
      let nw = [...waste]

      if (selected.type === 'waste') {
        nw = waste.slice(0, -1)
        nt = tableau.map((c) => [...c.map((cc) => ({ ...cc }))])
      } else {
        nt = tableau.map((c, ci) =>
          ci === selected.col
            ? c.slice(0, selected.cardIdx).map((cc) => ({ ...cc }))
            : [...c.map((cc) => ({ ...cc }))]
        )
      }

      nt = autoFlipTableau(nt)
      const isWon = nf.every((p) => p.length === 13)
      update({
        foundation: nf,
        tableau: nt,
        waste: nw,
        selected: null,
        moves: moves + 1,
        won: isWon,
      })
    } else {
      update({ selected: null })
    }
  }

  // Double-click: auto-move to foundation
  const doubleClickCard = (source: 'waste' | 'tableau', col?: number, cardIdx?: number) => {
    let card: Card | null = null
    if (source === 'waste' && waste.length) {
      card = waste[waste.length - 1]
    } else if (source === 'tableau' && col !== undefined) {
      const column = tableau[col]
      if (column.length > 0) card = column[column.length - 1]
      if (cardIdx !== undefined && cardIdx !== column.length - 1) return // only top card
    }
    if (!card) return

    // Find a valid foundation
    for (let i = 0; i < 4; i++) {
      if (canPlaceOnFoundation(card, foundation[i])) {
        const nf = foundation.map((p, fi) => (fi === i ? [...p, card!] : [...p]))
        let nt: Card[][]
        let nw = [...waste]

        if (source === 'waste') {
          nw = waste.slice(0, -1)
          nt = tableau.map((c) => [...c.map((cc) => ({ ...cc }))])
        } else {
          nt = tableau.map((c, ci) =>
            ci === col
              ? c.slice(0, -1).map((cc) => ({ ...cc }))
              : [...c.map((cc) => ({ ...cc }))]
          )
        }

        nt = autoFlipTableau(nt)
        const isWon = nf.every((p) => p.length === 13)
        update({
          foundation: nf,
          tableau: nt,
          waste: nw,
          selected: null,
          moves: moves + 1,
          won: isWon,
        })
        return
      }
    }
  }

  const executeMove = (targetCol: number) => {
    if (!selected) return
    const movingCards = getSelectedCards()
    if (!movingCards) return

    let nt: Card[][]
    let nw = [...waste]

    if (selected.type === 'waste') {
      nw = waste.slice(0, -1)
      nt = tableau.map((c, ci) =>
        ci === targetCol
          ? [...c.map((cc) => ({ ...cc })), ...movingCards]
          : [...c.map((cc) => ({ ...cc }))]
      )
    } else {
      nt = tableau.map((c, ci) => {
        if (ci === selected.col) return c.slice(0, selected.cardIdx).map((cc) => ({ ...cc }))
        if (ci === targetCol) return [...c.map((cc) => ({ ...cc })), ...movingCards]
        return [...c.map((cc) => ({ ...cc }))]
      })
    }

    nt = autoFlipTableau(nt)
    update({ tableau: nt, waste: nw, selected: null, moves: moves + 1 })
  }

  // ── Check if something is selected ──
  const isSelectedWaste = selected?.type === 'waste'
  const isSelectedTableau = (col: number, idx: number) =>
    selected?.type === 'tableau' && selected.col === col && selected.cardIdx <= idx

  // ── Card rendering ──
  const CardFace = ({ card, small }: { card: Card; small?: boolean }) => {
    const red = isRed(card.suit)
    const fs = small ? 11 : 13
    return (
      <div className="flex flex-col items-start p-[2px] w-full h-full" style={{ color: red ? '#dc2626' : '#1a1a2e' }}>
        <div style={{ fontSize: fs, fontWeight: 700, lineHeight: 1 }}>{RANK_SYM[card.rank]}</div>
        <div style={{ fontSize: fs - 1, lineHeight: 1, marginTop: -1 }}>{SUIT_SYM[card.suit]}</div>
      </div>
    )
  }

  const CardBack = () => (
    <div
      className="w-full h-full rounded-[3px]"
      style={{
        background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #2563eb 100%)',
        boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.15), inset 0 0 6px rgba(0,0,0,0.3)',
      }}
    >
      <div className="w-full h-full flex items-center justify-center text-white/20 text-[14px] font-bold">
        ✦
      </div>
    </div>
  )

  const CARD_W = 48
  const CARD_H = 66
  const FACE_DOWN_OFFSET = 6
  const FACE_UP_OFFSET = 20

  const renderCard = (
    card: Card,
    onClick: () => void,
    onDoubleClick?: () => void,
    highlight?: boolean,
  ) => (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className="rounded-[4px] cursor-pointer transition-all duration-100"
      style={{
        width: CARD_W,
        height: CARD_H,
        background: card.faceUp ? '#f8f8f0' : 'transparent',
        border: card.faceUp ? '1px solid #ccc' : 'none',
        boxShadow: highlight
          ? '0 0 0 2px #38bdf8, 0 0 8px rgba(56,189,248,0.4)'
          : card.faceUp
          ? '0 1px 3px rgba(0,0,0,0.15)'
          : 'none',
        flexShrink: 0,
      }}
    >
      {card.faceUp ? <CardFace card={card} /> : <CardBack />}
    </div>
  )

  const EmptySlot = ({ onClick, label }: { onClick?: () => void; label?: string }) => (
    <div
      onClick={onClick}
      className="rounded-[4px] border border-dashed border-white/20 flex items-center justify-center cursor-pointer hover:border-white/30 transition-colors"
      style={{ width: CARD_W, height: CARD_H }}
    >
      {label && <span className="text-white/15 text-[11px]">{label}</span>}
    </div>
  )

  return (
    <div className="absolute inset-0 flex flex-col bg-[#1a5c2a] select-none overflow-auto">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-black/20 shrink-0">
        <div className="flex items-center gap-3 text-[12px] text-green-100/80">
          <span>Moves: <span className="font-semibold text-white">{moves}</span></span>
        </div>
        <button
          onClick={newGame}
          className="px-2 py-0.5 text-[11px] rounded bg-white/10 hover:bg-white/20 text-green-100 border border-white/10 transition-colors"
        >
          New Game
        </button>
      </div>

      {/* Main area */}
      <div className="flex-1 p-3 flex flex-col gap-3 min-h-0">
        {/* Top row: Stock, Waste, spacer, Foundations */}
        <div className="flex items-start gap-2 shrink-0">
          {/* Stock */}
          {stock.length > 0 ? (
            <div onClick={drawStock}>
              {renderCard(stock[stock.length - 1], drawStock)}
            </div>
          ) : (
            <EmptySlot onClick={drawStock} label="↻" />
          )}

          {/* Waste */}
          {waste.length > 0 ? (
            renderCard(
              waste[waste.length - 1],
              selectWaste,
              () => doubleClickCard('waste'),
              isSelectedWaste,
            )
          ) : (
            <EmptySlot />
          )}

          <div className="flex-1" />

          {/* Foundations */}
          {foundation.map((pile, i) => (
            <div key={i}>
              {pile.length > 0 ? (
                renderCard(pile[pile.length - 1], () => clickFoundation(i))
              ) : (
                <EmptySlot onClick={() => clickFoundation(i)} label={SUIT_SYM[SUITS[i]]} />
              )}
            </div>
          ))}
        </div>

        {/* Tableau */}
        <div className="flex gap-2 flex-1 min-h-0">
          {tableau.map((col, ci) => (
            <div key={ci} className="relative" style={{ width: CARD_W, minHeight: CARD_H }}>
              {col.length === 0 ? (
                <EmptySlot onClick={() => clickEmptyTableau(ci)} label="K" />
              ) : (
                col.map((card, idx) => {
                  const offset = card.faceUp ? FACE_UP_OFFSET : FACE_DOWN_OFFSET
                  const top = col.slice(0, idx).reduce((acc, c) => acc + (c.faceUp ? FACE_UP_OFFSET : FACE_DOWN_OFFSET), 0)
                  const hl = isSelectedTableau(ci, idx)
                  return (
                    <div
                      key={idx}
                      className="absolute left-0"
                      style={{ top, zIndex: idx }}
                    >
                      {renderCard(
                        card,
                        () => card.faceUp ? selectTableau(ci, idx) : undefined,
                        () => card.faceUp ? doubleClickCard('tableau', ci, idx) : undefined,
                        hl,
                      )}
                    </div>
                  )
                })
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Win overlay */}
      {won && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 animate-in fade-in">
          <div className="text-center">
            <div className="text-4xl mb-2">🏆</div>
            <div className="text-2xl font-bold text-yellow-300 mb-1">You Win!</div>
            <div className="text-[13px] text-green-200/80 mb-4">Completed in {moves} moves</div>
            <button
              onClick={newGame}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
