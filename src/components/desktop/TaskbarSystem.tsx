'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Volume2, VolumeX, Wifi, Search, ChevronUp } from 'lucide-react'
import { PROJECTS } from '@/data/allProjects'

// Every project is searchable from the Start menu; the id matches the
// `project-<id>` windows that Desktop already knows how to render.
const projectPrograms: Program[] = PROJECTS.map((p) => ({
  id: `project-${p.id}`,
  name: p.name,
  icon: '/win7/icons/folder.png',
  type: 'document',
  description: p.meta,
  keywords: [p.title, p.description, p.language, ...p.tech].join(' ').toLowerCase(),
}))

// ── Data ────────────────────────────────────────────────────────────────────
export type ProgramType = 'app' | 'document' | 'system'

export type Program = {
  id: string
  name: string
  icon: string // path to a real Win7 icon PNG
  type: ProgramType
  description?: string
  keywords?: string // extra lowercase text the Start search matches against
}

export const systemPrograms: Program[] = [
  { id: 'browser', name: 'Internet', icon: '/win7/icons/internet-explorer.png', type: 'app', description: 'My pages, feed & search' },
  { id: 'projects', name: 'Projects', icon: '/win7/icons/folder.png', type: 'system', description: 'My builds & hardware' },
  { id: 'resume', name: 'Dharani_CV.pdf', icon: '/win7/icons/pdf.png', type: 'document' },
  { id: 'terminal', name: 'Command Prompt', icon: '/win7/icons/cmd.png', type: 'system' },
  { id: 'control-panel', name: 'Control Panel (Skills)', icon: '/win7/icons/control-panel.png', type: 'system' },
  { id: 'games', name: 'Games', icon: '/win7/icons/games.svg', type: 'app', description: 'Minesweeper · Solitaire · Snake' },
  { id: 'computer', name: 'Computer', icon: '/win7/icons/computer.png', type: 'system', description: 'Drives & files' },
  { id: 'guide', name: 'Read Me — Start Here', icon: '/win7/icons/txt.png', type: 'document' },
]

// Apps pinned to the taskbar (always shown; highlight when running).
export const pinnedApps: Program[] = [
  { id: 'browser', name: 'Internet', icon: '/win7/icons/internet-explorer.png', type: 'app' },
  { id: 'computer', name: 'Computer', icon: '/win7/icons/computer.png', type: 'system' },
  { id: 'projects', name: 'Projects', icon: '/win7/icons/folder.png', type: 'system' },
  { id: 'terminal', name: 'Command Prompt', icon: '/win7/icons/cmd.png', type: 'system' },
  { id: 'control-panel', name: 'Control Panel', icon: '/win7/icons/control-panel.png', type: 'system' },
]

// Shared icon renderer — real Win7 PNGs everywhere.
export function AppIcon({
  src,
  className,
  alt = '',
  style,
}: {
  src: string
  className?: string
  alt?: string
  style?: React.CSSProperties
}) {
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      style={style}
      className={`object-contain select-none ${className ?? ''}`}
    />
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────--
function formatTime(d: Date): string {
  let h = d.getHours()
  const m = d.getMinutes()
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`
}

function formatDate(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`
}

// ── Component ─────────────────────────────────────────────────────────────--
type TaskWin = { id: string; title: string; icon: string; minimized: boolean; focused: boolean }

type Props = {
  programs?: Program[]
  openWindows?: TaskWin[]
  onWindowButton?: (id: string) => void
  onLaunchApp?: (program: Program) => void
  onShutDown?: () => void
  onShowDesktop?: () => void
}

type TrayPanel = null | 'vol' | 'net' | 'clock' | 'hidden'

export default function TaskbarSystem({
  programs = systemPrograms,
  openWindows = [],
  onWindowButton,
  onLaunchApp,
  onShutDown,
  onShowDesktop,
}: Props) {
  const [isStartOpen, setIsStartOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  // Start null so server & client first paint match — set on mount (no hydration mismatch).
  const [currentTime, setCurrentTime] = useState<Date | null>(null)

  // System-tray flyouts + (cosmetic) volume state.
  const [tray, setTray] = useState<TrayPanel>(null)
  const [volume, setVolume] = useState(70)
  const [muted, setMuted] = useState(false)
  const toggleTray = (k: Exclude<TrayPanel, null>) => setTray((t) => (t === k ? null : k))

  // Live clock
  useEffect(() => {
    setCurrentTime(new Date())
    const t = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return programs
    return [...programs, ...projectPrograms].filter(
      (p) => p.name.toLowerCase().includes(q) || p.keywords?.includes(q),
    )
  }, [programs, searchQuery])

  // Merge pinned apps with running windows (running pinned apps just light up).
  const taskbarItems = useMemo(() => {
    const pinnedIds = new Set(pinnedApps.map((p) => p.id))
    const fromPinned = pinnedApps.map((p) => ({
      id: p.id,
      title: p.name,
      icon: p.icon,
      program: p as Program | null,
      win: openWindows.find((w) => w.id === p.id),
    }))
    const extras = openWindows
      .filter((w) => !pinnedIds.has(w.id))
      .map((w) => ({ id: w.id, title: w.title, icon: w.icon, program: null as Program | null, win: w }))
    return [...fromPinned, ...extras]
  }, [openWindows])

  const launch = (p: Program) => {
    onLaunchApp?.(p)
    setIsStartOpen(false)
    setSearchQuery('')
  }

  const systemLinks: { label: string; appId: string }[] = [
    { label: 'Documents', appId: 'resume' },
    { label: 'Projects', appId: 'projects' },
    { label: 'Games', appId: 'games' },
    { label: 'Computer', appId: 'computer' },
    { label: 'Control Panel', appId: 'control-panel' },
    { label: 'Help and Support', appId: 'guide' },
  ]

  return (
    <>
      {/* Click-away layer to dismiss the Start Menu */}
      <AnimatePresence>
        {isStartOpen && (
          <motion.div
            key="start-backdrop"
            className="fixed inset-0 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsStartOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Taskbar ──────────────────────────────────────────────────────── */}
      <footer
        className="fixed bottom-0 left-0 w-full h-12 z-50 flex items-center justify-between px-2
                   win7-glass"
      >
        {/* Left: Start Orb + pinned apps */}
        <div className="flex items-center gap-1">
          <StartOrb open={isStartOpen} onClick={() => setIsStartOpen((v) => !v)} />

          <div className="ml-1 flex items-center gap-1 overflow-x-auto">
            {taskbarItems.map((it) => {
              const open = it.win
              const cls = !open
                ? 'border-transparent hover:bg-white/12 hover:border-white/20'
                : open.focused && !open.minimized
                  ? 'bg-white/22 border-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_12px_rgba(56,189,248,0.15)]'
                  : `border-white/15 hover:bg-white/12 ${open.minimized ? 'bg-white/5 opacity-65' : 'bg-white/10'}`
              return (
                <button
                  key={it.id}
                  title={it.title}
                  onClick={() => (open ? onWindowButton?.(it.id) : it.program && onLaunchApp?.(it.program))}
                  className={`relative flex items-center gap-1.5 h-10 rounded border transition-colors ${open ? 'px-2.5 max-w-[180px]' : 'px-2.5 justify-center'} ${cls}`}
                >
                  <AppIcon src={it.icon} className="w-8 h-8 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]" />
                  {open && <span className="text-xs text-sky-50 truncate hidden sm:block">{it.title}</span>}
                </button>
              )
            })}
          </div>
        </div>

        {/* Right: System tray + Aero Peek */}
        <div className="flex items-center h-full">
          <button
            onClick={() => toggleTray('hidden')}
            title="Show hidden icons"
            className={`grid place-items-center w-7 h-9 rounded text-sky-50/80 ${tray === 'hidden' ? 'bg-white/15' : 'hover:bg-white/10'}`}
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            onClick={() => toggleTray('net')}
            title="Network"
            className={`grid place-items-center w-8 h-9 rounded ${tray === 'net' ? 'bg-white/15' : 'hover:bg-white/10'}`}
          >
            <Wifi className="w-4 h-4 text-sky-50/90" />
          </button>
          <button
            onClick={() => toggleTray('vol')}
            title="Volume"
            className={`grid place-items-center w-8 h-9 rounded ${tray === 'vol' ? 'bg-white/15' : 'hover:bg-white/10'}`}
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-sky-50/90" />
            ) : (
              <Volume2 className="w-4 h-4 text-sky-50/90" />
            )}
          </button>
          <button
            onClick={() => toggleTray('clock')}
            title="Date and time"
            className={`flex flex-col items-center justify-center leading-tight px-2 h-9 rounded text-sky-50 select-none min-w-[60px] ${tray === 'clock' ? 'bg-white/15' : 'hover:bg-white/10'}`}
          >
            <span className="text-xs font-medium tabular-nums">{currentTime ? formatTime(currentTime) : ' '}</span>
            <span className="text-[10px] text-sky-100/70 tabular-nums">{currentTime ? formatDate(currentTime) : ' '}</span>
          </button>
          {/* Aero Peek */}
          <button
            onClick={() => onShowDesktop?.()}
            title="Show desktop"
            className="h-full w-[12px] border-l border-white/25 hover:bg-white/25 hover:shadow-[inset_0_0_8px_rgba(255,255,255,0.1)] transition-all"
          />
        </div>
      </footer>

      {/* ── Start Menu ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isStartOpen && (
          <motion.div
            key="start-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            style={{ transformOrigin: 'bottom left' }}
            className="fixed bottom-12 left-0 w-[410px] max-w-[94vw] h-[520px] max-h-[calc(100vh-3.5rem)] z-50
                       flex flex-col p-[6px] pb-0 font-win7
                       win7-startmenu"
          >
            {/* Body: split layout */}
            <div className="flex flex-1 min-h-0">
              {/* Left column — programs (solid light) */}
              <div className="w-[62%] bg-white text-black flex flex-col min-h-0 border border-[#8a96a6] rounded-[4px] overflow-hidden">
                {searchQuery.trim() && (
                  <div className="px-2.5 pt-1.5 text-[12px] text-[#1e395b]">
                    Programs and projects ({filtered.length})
                  </div>
                )}
                <ul className="flex-1 overflow-y-auto p-1">
                  {filtered.length === 0 && (
                    <li className="px-2 py-3 text-[12px] text-[#6d6d6d]">No items match your search.</li>
                  )}
                  {filtered.map((p) => (
                    <li key={p.id}>
                      <button
                        onClick={() => launch(p)}
                        className="w-full flex items-center gap-2 px-1.5 py-[3px] rounded-[3px] text-left
                                   border border-transparent hover:border-[#aecff7]
                                   hover:bg-gradient-to-b hover:from-[#f2f8fe] hover:to-[#d6e8fb]"
                      >
                        <AppIcon src={p.icon} className="w-8 h-8 shrink-0" />
                        <span className="min-w-0">
                          <span className="block text-[12px] truncate">{p.name}</span>
                          {p.description && (
                            <span className="block text-[11px] text-[#6d6d6d] truncate">{p.description}</span>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mx-2 border-t border-[#d6dbe3]" />
                <div className="relative m-2">
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQuery.trim() && filtered[0]) launch(filtered[0])
                      else if (e.key === 'Escape') setIsStartOpen(false)
                    }}
                    placeholder="Search programs and files"
                    className="w-full h-[24px] border border-[#a7b3c1] bg-white pl-2 pr-7 text-[12px] text-black
                               placeholder:italic placeholder:text-[#6d6d6d] outline-none"
                  />
                  <Search className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#4a6f9c] pointer-events-none" />
                </div>
              </div>

              {/* Right column — user + system links */}
              <div className="w-[38%] flex flex-col text-white pl-2 pr-1 pt-1">
                {/* User header */}
                <div className="flex flex-col items-center -mt-7 mb-1">
                  <div className="w-[56px] h-[56px] p-[4px] rounded-[4px] border border-[#1c3a63] bg-gradient-to-b from-[#eef5fc] to-[#a9c4e2] shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                    <AppIcon src="/profile_pic.png" className="w-full h-full !object-cover border border-[#5c7da3]" />
                  </div>
                </div>
                <div className="px-2 py-1.5 text-[12px] [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]">Dharani Sundharam</div>

                {/* System links */}
                <nav className="flex flex-col text-[12px]">
                  {systemLinks.map(({ label, appId }) => (
                    <button
                      key={label}
                      onClick={() => {
                        const prog = programs.find((p) => p.id === appId)
                        if (prog) launch(prog)
                      }}
                      className="px-2 py-1.5 rounded-[3px] border border-transparent text-left [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]
                                 hover:border-white/40 hover:bg-white/20"
                    >
                      {label}
                    </button>
                  ))}
                </nav>
              </div>
            </div>

            {/* Footer: Shut down, under the right-hand column */}
            <div className="flex justify-end py-[7px] pr-1">
              <button
                onClick={() => {
                  setIsStartOpen(false)
                  onShutDown?.()
                }}
                className="win7-shutdown h-[24px] px-3 text-[12px]"
              >
                Shut down
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── System-tray flyouts ──────────────────────────────────────────── */}
      {tray && <div className="fixed inset-0 z-40" onClick={() => setTray(null)} />}
      <AnimatePresence>
        {tray === 'vol' && (
          <VolumeFlyout
            key="vol"
            value={volume}
            muted={muted}
            onChange={(v) => {
              setVolume(v)
              if (v > 0) setMuted(false)
            }}
            onToggleMute={() => setMuted((m) => !m)}
          />
        )}
        {tray === 'net' && <NetworkFlyout key="net" />}
        {tray === 'clock' && <ClockFlyout key="clock" now={currentTime} />}
        {tray === 'hidden' && <HiddenFlyout key="hidden" />}
      </AnimatePresence>
    </>
  )
}

// ── System-tray flyouts ───────────────────────────────────────────────────--
const popAnim = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.98 },
  transition: { duration: 0.12 },
}
const flyoutBase =
  'fixed bottom-[52px] right-2 z-50 rounded-md border border-white/25 bg-white/90 text-slate-800 ' +
  'shadow-[0_8px_40px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.1)] backdrop-blur-xl font-win7'

function VolumeFlyout({
  value,
  muted,
  onChange,
  onToggleMute,
}: {
  value: number
  muted: boolean
  onChange: (v: number) => void
  onToggleMute: () => void
}) {
  const shown = muted ? 0 : value
  return (
    <motion.div {...popAnim} className={`${flyoutBase} w-[80px] p-2 flex flex-col items-center gap-2`}>
      <span className="text-[11px]">Speakers</span>
      <input
        type="range"
        min={0}
        max={100}
        value={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
        className="h-32 w-2 accent-sky-500 cursor-pointer touch-none"
      />
      <span className="text-[11px] tabular-nums">{shown}</span>
      <button
        onClick={onToggleMute}
        className="grid place-items-center w-7 h-7 rounded border border-slate-300 hover:bg-slate-100"
      >
        {shown === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </motion.div>
  )
}

function NetworkFlyout() {
  const nets = [
    { name: 'DharaniOS-5G', state: 'Connected, secured', strong: true },
    { name: 'RMD-Campus', state: '', strong: false },
    { name: 'iTNT-Lab', state: '', strong: false },
  ]
  return (
    <motion.div {...popAnim} className={`${flyoutBase} w-64 p-2`}>
      <div className="text-[12px] font-semibold px-1 pb-1.5 mb-1 border-b border-slate-200">
        Wireless Network Connection
      </div>
      {nets.map((n) => (
        <div key={n.name} className="flex items-center gap-2 px-1 py-1.5 rounded hover:bg-sky-100">
          <Wifi className={`w-4 h-4 shrink-0 ${n.strong ? 'text-sky-600' : 'text-slate-400'}`} />
          <div className="min-w-0">
            <div className="text-[12px] truncate">{n.name}</div>
            {n.state && <div className="text-[10px] text-slate-500">{n.state}</div>}
          </div>
        </div>
      ))}
      <button className="mt-1 w-full text-left text-[12px] text-sky-700 px-1 py-1 rounded hover:bg-sky-100">
        Open Network and Sharing Center
      </button>
    </motion.div>
  )
}

function ClockFlyout({ now }: { now: Date | null }) {
  const d = now ?? new Date()
  return (
    <motion.div {...popAnim} className={`${flyoutBase} w-64 p-3`}>
      <div className="text-center text-[13px] font-semibold">
        {d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
      </div>
      <div className="text-center text-2xl tabular-nums my-1">{formatTime(d)}</div>
      <MonthCalendar date={d} />
    </motion.div>
  )
}

function MonthCalendar({ date }: { date: Date }) {
  const y = date.getFullYear()
  const m = date.getMonth()
  const today = date.getDate()
  const firstDow = new Date(y, m, 1).getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const cells: (number | null)[] = []
  for (let i = 0; i < firstDow; i++) cells.push(null)
  for (let dd = 1; dd <= days; dd++) cells.push(dd)
  return (
    <div className="mt-2">
      <div className="grid grid-cols-7 text-[10px] text-slate-400 mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
          <div key={i} className="text-center">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5 text-[11px]">
        {cells.map((c, i) => (
          <div
            key={i}
            className={`text-center py-0.5 rounded ${c === today ? 'bg-sky-500 text-white font-semibold' : 'text-slate-700'}`}
          >
            {c ?? ''}
          </div>
        ))}
      </div>
    </div>
  )
}

function HiddenFlyout() {
  return (
    <motion.div {...popAnim} className={`${flyoutBase} w-36 p-2`}>
      <div className="grid grid-cols-3 gap-2 place-items-center">
        <button title="Action Center" className="grid place-items-center w-8 h-8 rounded hover:bg-slate-100">
          <AppIcon src="/win7/icons/control-panel.png" className="w-5 h-5" />
        </button>
        <button title="Safely Remove Hardware" className="grid place-items-center w-8 h-8 rounded hover:bg-slate-100">
          <AppIcon src="/win7/icons/computer.png" className="w-5 h-5" />
        </button>
      </div>
      <button className="mt-1.5 w-full text-[11px] text-sky-700 px-1 py-0.5 rounded hover:bg-sky-100">
        Customize…
      </button>
    </motion.div>
  )
}

// ── Start Orb ─────────────────────────────────────────────────────────────--
// Real Win7 orb sprite (normal/hover swap); falls back to the CSS orb if the
// image is missing.
function StartOrb({ open, onClick }: { open: boolean; onClick: () => void }) {
  const [hover, setHover] = useState(false)
  const [imgOk, setImgOk] = useState(true)
  const src = open || hover ? '/win7/orb/orb-hover.png' : '/win7/orb/orb-normal.png'

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label="Start"
      className="relative grid place-items-center w-14 h-12 shrink-0 group"
    >
      {imgOk ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt="Start"
          draggable={false}
          onError={() => setImgOk(false)}
          className={`w-12 h-12 object-contain -translate-y-[1px] select-none transition-all duration-200 active:scale-90 ${
            open || hover
              ? 'drop-shadow-[0_0_18px_rgba(130,225,255,0.9)] brightness-110'
              : 'drop-shadow-[0_0_8px_rgba(56,189,248,0.35)] group-hover:drop-shadow-[0_0_14px_rgba(56,189,248,0.6)]'
          }`}
        />
      ) : (
        <CssOrb open={open} />
      )}
    </button>
  )
}

// CSS fallback orb — only shown if the sprite fails to load.
function CssOrb({ open }: { open: boolean }) {
  return (
    <span
      className={`relative w-10 h-10 rounded-full grid place-items-center
        bg-[radial-gradient(circle_at_50%_30%,#7dd3fc_0%,#0369a1_55%,#0c2a4d_100%)]
        border border-sky-200/40 shadow-[inset_0_1px_2px_rgba(255,255,255,0.6),0_2px_6px_rgba(0,0,0,0.4)]
        ${open ? 'shadow-[0_0_18px_rgba(56,189,248,0.9)]' : ''}`}
    >
      <span className="grid grid-cols-2 gap-[2px] w-5 h-5 [transform:perspective(60px)_rotateY(-12deg)]">
        <span className="rounded-[1px] bg-[#f25022]" />
        <span className="rounded-[1px] bg-[#7fba00]" />
        <span className="rounded-[1px] bg-[#00a4ef]" />
        <span className="rounded-[1px] bg-[#ffb900]" />
      </span>
      <span className="pointer-events-none absolute inset-x-1 top-1 h-3 rounded-full bg-white/30 blur-[1px]" />
    </span>
  )
}
