'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import portfolio from '@/data/portfolio.json'
import { PROJECTS, formatUpdated, type Project } from '@/data/allProjects'
import { agentEnabled, useChat } from '@/lib/agent'

// Portrait phones get a Windows Phone 7 start screen instead of the desktop:
// the same content, laid out for a thumb. Landscape still boots the desktop.

const P = portfolio
const ACCENT = '#1ba1e2' // the Windows Phone 7 default "blue" accent

type Screen =
  | { id: 'start' }
  | { id: 'me' }
  | { id: 'projects' }
  | { id: 'project'; project: Project }
  | { id: 'skills' }
  | { id: 'contact' }
  | { id: 'chat' }

const imagesOf = (p: Project) => (p.images?.length ? p.images : p.image ? [p.image] : [])

export default function PhoneOS() {
  const [stack, setStack] = useState<Screen[]>([{ id: 'start' }])
  const screen = stack[stack.length - 1]

  // Each screen is a history entry, so the phone's own Back button works too.
  const open = useCallback((s: Screen) => {
    window.history.pushState({ phone: true }, '')
    setStack((st) => [...st, s])
  }, [])
  useEffect(() => {
    const onPop = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const back = () => stack.length > 1 && window.history.back()
  const home = () => stack.length > 1 && window.history.go(-(stack.length - 1))

  return (
    <div className="fixed inset-0 flex flex-col bg-black text-white font-win7 select-none">
      <StatusBar />
      <div key={stack.length} className="flex-1 min-h-0 overflow-y-auto overscroll-contain animate-phone-turn">
        {screen.id === 'start' && <Start open={open} />}
        {screen.id === 'me' && <Me />}
        {screen.id === 'projects' && <Projects open={open} />}
        {screen.id === 'project' && <ProjectPage project={screen.project} />}
        {screen.id === 'skills' && <Skills open={open} />}
        {screen.id === 'contact' && <Contact />}
        {screen.id === 'chat' && <Chat />}
      </div>

      {/* hardware buttons: Back, Start, Search */}
      <div className="h-12 shrink-0 flex items-center justify-around bg-black border-t border-white/10">
        <button aria-label="Back" onClick={back} className="w-16 h-full grid place-items-center active:opacity-50">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2">
            <path d="M20 12H5M11 5l-7 7 7 7" />
          </svg>
        </button>
        <button aria-label="Start" onClick={home} className="w-16 h-full grid place-items-center active:opacity-50">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
            <path d="M2 4.6l8.2-1.1v7.9H2zM11.2 3.3L22 1.8v9.6H11.2zM2 12.4h8.2v7.9L2 19.2zM11.2 12.4H22V22l-10.8-1.5z" />
          </svg>
        </button>
        <button
          aria-label="Search projects"
          onClick={() => screen.id !== 'projects' && open({ id: 'projects' })}
          className="w-16 h-full grid place-items-center active:opacity-50"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2">
            <circle cx="10" cy="10" r="6.5" />
            <path d="M15 15l6 6" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function StatusBar() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setTime(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`)
    }
    tick()
    const t = setInterval(tick, 15000)
    return () => clearInterval(t)
  }, [])
  return <div className="h-7 shrink-0 px-4 flex items-center justify-end text-[13px] text-white/90">{time}</div>
}

// ── Start screen ─────────────────────────────────────────────────────────────
function Tile({
  label,
  wide,
  onClick,
  href,
  children,
  background = ACCENT,
}: {
  label: string
  wide?: boolean
  onClick?: () => void
  href?: string
  children?: React.ReactNode
  background?: string
}) {
  const cls = `relative block overflow-hidden text-left active:scale-[0.97] transition-transform ${
    wide ? 'col-span-2 aspect-[2.07/1]' : 'aspect-square'
  }`
  const inner = (
    <>
      {children}
      <span className="absolute left-2.5 bottom-1.5 right-2 text-[14px] leading-tight truncate">{label}</span>
    </>
  )
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls} style={{ background }}>
      {inner}
    </a>
  ) : (
    <button onClick={onClick} className={cls} style={{ background }}>
      {inner}
    </button>
  )
}

const tileIcon = 'absolute inset-0 m-auto w-[42%] h-[42%] object-contain -translate-y-1.5'

function Start({ open }: { open: (s: Screen) => void }) {
  const latest = PROJECTS.filter((p) => p.updated).slice(0, 4)
  const [i, setI] = useState(0)
  // Live tile: cycle through the most recently pushed projects.
  useEffect(() => {
    if (latest.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % latest.length), 4000)
    return () => clearInterval(t)
  }, [latest.length])
  const live = latest[i]

  return (
    <div className="px-5 pt-10 pb-8">
      <div className="grid grid-cols-2 gap-2.5 max-w-[420px]">
        <Tile label={P.profile.name} wide onClick={() => open({ id: 'me' })} background="#1f1f1f">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={P.profile.avatar} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />
          <span className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 to-transparent" />
        </Tile>

        <Tile label="Projects" onClick={() => open({ id: 'projects' })}>
          <span className="absolute right-3 top-1 text-[52px] font-light leading-none">{PROJECTS.length}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/win7/icons/folder.png" alt="" className="absolute left-3 top-3 w-9 h-9" />
        </Tile>
        <Tile label="Skills" onClick={() => open({ id: 'skills' })}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/win7/icons/control-panel.png" alt="" className={tileIcon} />
        </Tile>

        {live && (
          <Tile label="Latest work" wide onClick={() => open({ id: 'project', project: live })}>
            <span key={live.id} className="absolute inset-x-2.5 top-2 animate-phone-flip">
              <span className="block text-[19px] leading-tight line-clamp-2">{live.name}</span>
              <span className="block text-[12px] text-white/80 mt-0.5">updated {formatUpdated(live.updated)}</span>
            </span>
          </Tile>
        )}

        <Tile label="Résumé" href="/resume.pdf">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/win7/icons/pdf.png" alt="" className={tileIcon} />
        </Tile>
        <Tile label="Contact" onClick={() => open({ id: 'contact' })}>
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" className={tileIcon}>
            <rect x="2.5" y="5" width="19" height="14" />
            <path d="M2.5 5.5l9.5 7.5 9.5-7.5" />
          </svg>
        </Tile>
        <Tile label="GitHub" href={P.profile.social.github} background="#24292f">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/win7/icons/github.png" alt="" className={`${tileIcon} invert`} />
        </Tile>
        <Tile label="LinkedIn" href={P.profile.social.linkedin} background="#0a66c2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/win7/icons/linkedin.png" alt="" className={tileIcon} />
        </Tile>
        {agentEnabled && (
          <Tile label="Messenger" wide onClick={() => open({ id: 'chat' })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/win7/icons/messenger.svg" alt="" className="absolute left-3 top-3 w-10 h-10" />
            <span className="absolute left-16 top-4 right-3 text-[15px] leading-tight">Ask my assistant about my work</span>
          </Tile>
        )}
      </div>
      <p className="mt-6 text-[12px] text-white/45">Turn the phone sideways for the full Windows 7 desktop.</p>
    </div>
  )
}

// ── Page chrome: small app title, large light page title ────────────────────
function Page({ app, title, children }: { app: string; title: string; children: React.ReactNode }) {
  return (
    <div className="px-5 pt-3 pb-10 select-text">
      <div className="text-[15px] font-semibold uppercase tracking-wide">{app}</div>
      <h1 className="text-[52px] font-light leading-[1.05] -ml-0.5 mb-5 lowercase">{title}</h1>
      {children}
    </div>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="text-[22px] font-light mb-1" style={{ color: ACCENT }}>
        {title}
      </h2>
      {children}
    </section>
  )
}

function Me() {
  return (
    <Page app={P.profile.name} title="about">
      <p className="text-[17px] leading-snug font-light">{P.profile.tagline}</p>
      <p className="mt-3 text-[15px] leading-relaxed text-white/75">{P.profile.bio}</p>
      <div className="mt-6" />
      <Group title="experience">
        {P.experience.map((e) => (
          <div key={e.id} className="mb-3">
            <div className="text-[18px]">{e.role}</div>
            <div className="text-[14px] text-white/60">{e.company}</div>
            <ul className="mt-1.5 space-y-1 text-[14px] text-white/75 leading-snug">
              {e.description.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        ))}
      </Group>
      <Group title="education">
        {P.education.map((e) => (
          <div key={e.id} className="mb-2">
            <div className="text-[18px] leading-tight">{e.degree}</div>
            <div className="text-[14px] text-white/60">
              {e.school} · {e.date}
            </div>
          </div>
        ))}
      </Group>
    </Page>
  )
}

function ProjectRow({ p, onClick }: { p: Project; onClick: () => void }) {
  return (
    <button onClick={onClick} className="block w-full text-left py-2.5 active:opacity-60">
      <div className="text-[26px] font-light leading-tight">{p.name}</div>
      <div className="text-[14px] text-white/55 truncate">
        {[p.meta, p.updated && formatUpdated(p.updated)].filter(Boolean).join(' · ')}
      </div>
    </button>
  )
}

function Projects({ open }: { open: (s: Screen) => void }) {
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const list = needle
    ? PROJECTS.filter((p) => [p.name, p.title, p.description, p.language, ...p.tech].join(' ').toLowerCase().includes(needle))
    : PROJECTS
  return (
    <Page app="Dharani" title="projects">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="search"
        className="w-full mb-3 px-3 py-2.5 bg-white/85 text-black text-[17px] placeholder-black/45 outline-none focus:bg-white"
      />
      {list.map((p) => (
        <ProjectRow key={p.id} p={p} onClick={() => open({ id: 'project', project: p })} />
      ))}
      {list.length === 0 && <p className="text-[15px] text-white/55 py-4">No projects match that.</p>}
    </Page>
  )
}

function ProjectPage({ project: p }: { project: Project }) {
  const images = imagesOf(p)
  return (
    <Page app="projects" title={p.name}>
      {images.length > 0 && (
        <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 snap-x snap-mandatory">
          {images.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={p.name} className="h-52 max-w-[85vw] object-cover snap-center shrink-0" />
          ))}
        </div>
      )}
      <div className="text-[14px] text-white/55 mb-2">
        {[p.meta, p.updated && `updated ${formatUpdated(p.updated)}`].filter(Boolean).join(' · ')}
      </div>
      <p className="text-[17px] leading-snug font-light">{p.description}</p>
      {p.detail && <p className="mt-3 text-[15px] leading-relaxed text-white/75">{p.detail}</p>}
      {p.tech.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {p.tech.map((t) => (
            <span key={t} className="px-2 py-1 text-[13px] border border-white/35">
              {t}
            </span>
          ))}
        </div>
      )}
      {p.url && (
        <a
          href={p.url.replace(/\.git$/, '')}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-block px-4 py-2 border-2 border-white text-[16px] active:bg-white active:text-black"
        >
          view on GitHub
        </a>
      )}
    </Page>
  )
}

// Skills are backed by evidence: each one lists the projects that used it.
function Skills({ open }: { open: (s: Screen) => void }) {
  const used = (skill: string) => {
    const words = skill.toLowerCase().split(/[\s/&()]+/).filter((w) => w.length > 2)
    return PROJECTS.filter((p) => {
      const hay = [p.language, ...p.tech].join(' ').toLowerCase()
      return words.some((w) => hay.includes(w))
    })
  }
  return (
    <Page app="Dharani" title="skills">
      {P.skills.map((s) => {
        const projects = used(s)
        return (
          <div key={s} className="py-2">
            <div className="text-[24px] font-light leading-tight">{s}</div>
            {projects.length > 0 && (
              <div className="text-[14px] leading-snug">
                {projects.slice(0, 4).map((p, i) => (
                  <button key={p.id} onClick={() => open({ id: 'project', project: p })} style={{ color: ACCENT }}>
                    {i > 0 && <span className="text-white/40">, </span>}
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </Page>
  )
}

function Contact() {
  const rows = [
    { label: 'send email', value: P.profile.social.email, href: `mailto:${P.profile.social.email}` },
    { label: 'GitHub', value: P.profile.social.github.replace('https://', ''), href: P.profile.social.github },
    { label: 'LinkedIn', value: 'dharani-sundharam', href: P.profile.social.linkedin },
    { label: 'résumé', value: 'PDF', href: '/resume.pdf' },
  ]
  return (
    <Page app={P.profile.name} title="contact">
      {rows.map((r) => (
        <a key={r.label} href={r.href} target="_blank" rel="noreferrer" className="block py-2.5 active:opacity-60">
          <div className="text-[26px] font-light leading-tight">{r.label}</div>
          <div className="text-[14px] truncate" style={{ color: ACCENT }}>
            {r.value}
          </div>
        </a>
      ))}
    </Page>
  )
}

function Chat() {
  const { messages, busy, error, send } = useChat()
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => endRef.current?.scrollIntoView({ block: 'end' }), [messages, busy, error])
  const submit = () => {
    if (!draft.trim() || busy) return
    send(draft)
    setDraft('')
  }
  return (
    <Page app="Messenger" title="assistant">
      <p className="text-[13px] text-white/55 mb-4">
        An automated assistant. It answers from what is published on this site and can be wrong.
      </p>
      {messages.map((m, i) => (
        <div
          key={i}
          className={`mb-2.5 max-w-[85%] px-3 py-2 text-[15px] leading-snug whitespace-pre-wrap ${m.role === 'user' ? 'ml-auto' : ''}`}
          style={{ background: m.role === 'user' ? ACCENT : '#2b2b2b' }}
        >
          {m.content}
        </div>
      ))}
      {busy && <div className="text-[13px] text-white/55">typing…</div>}
      {error && <div className="text-[13px] text-[#ff6b6b]">{error}</div>}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="mt-4 flex gap-2"
      >
        <input
          value={draft}
          maxLength={1000}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="type a message"
          className="flex-1 min-w-0 px-3 py-2.5 bg-white/85 text-black text-[16px] placeholder-black/45 outline-none focus:bg-white"
        />
        <button disabled={busy || !draft.trim()} className="px-4 border-2 border-white text-[15px] disabled:opacity-40">
          send
        </button>
      </form>
      <div ref={endRef} />
    </Page>
  )
}
