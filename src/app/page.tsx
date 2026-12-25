'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import BiosScreen from '@/components/desktop/BiosScreen'
import LoginScreen from '@/components/desktop/LoginScreen'
import Desktop from '@/components/desktop/Desktop'
import MobileLayer from '@/components/desktop/MobileLayer'
import PhoneOS from '@/components/phone/PhoneOS'
import portfolio from '@/data/portfolio.json'
import { PROJECTS } from '@/data/allProjects'

type Phase = 'bios' | 'booting' | 'login' | 'desktop'

export default function Home() {
  const [phase, setPhase] = useState<Phase>('bios')
  const rootRef = useRef<HTMLDivElement>(null)
  const chimeRef = useRef<HTMLAudioElement | null>(null)

  // Touch device held upright → phone UI. Unknown (null) until mounted, so the
  // static HTML and the first client render agree.
  const [phone, setPhone] = useState<boolean | null>(null)
  useEffect(() => {
    // `?view=phone` forces the phone UI, for previewing it on a computer.
    const forced = new URLSearchParams(window.location.search).get('view') === 'phone'
    const check = () =>
      setPhone(forced || (window.matchMedia('(pointer: coarse)').matches && window.innerHeight > window.innerWidth))
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Fired from the BIOS "press any key" — the one user gesture that lets us
  // (a) go fullscreen and (b) preload the startup chime for later playback.
  const startBoot = useCallback(() => {
    const el = rootRef.current ?? document.documentElement
    // Fullscreen is blocked in some embeds (iframes/webviews) — ignore failure.
    // On mobile, lock to landscape once we're fullscreen (best-effort).
    Promise.resolve(el.requestFullscreen?.())
      .then(() => {
        const orient = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
        orient?.lock?.('landscape').catch(() => {})
      })
      .catch(() => {})

    // Startup chime plays NOW, over the "Starting Windows" screen. Firing it
    // inside this gesture handler guarantees autoplay is allowed. Keep the ref
    // so it isn't garbage-collected mid-playback.
    const a = new Audio('/win7/sounds/startup.mp3')
    a.play().catch(() => {})
    chimeRef.current = a

    setPhase('booting')
  }, [])

  // Boot video finished → reveal the login screen.
  const onBootEnd = useCallback(() => setPhase('login'), [])

  // The intro is ~20s. Esc (or the Skip button) jumps straight to the desktop.
  useEffect(() => {
    if (phase !== 'booting' && phase !== 'login') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPhase('desktop')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  if (phone) {
    return (
      <main className="fixed inset-0 overflow-hidden bg-black">
        <PhoneOS />
        <PlainSummary />
      </main>
    )
  }

  return (
    <main ref={rootRef} className="fixed inset-0 overflow-hidden bg-black font-win7 win7-cursor">
      {phone === null && <div className="fixed inset-0 z-[9998] bg-black" />}
      {phase === 'bios' && <BiosScreen onProceed={startBoot} />}
      {phase === 'booting' && <BootVideo onEnd={onBootEnd} />}
      {phase === 'login' && <LoginScreen onLogin={() => setPhase('desktop')} />}
      {phase === 'desktop' && <Desktop />}
      {phase !== 'desktop' && (
        <button
          onClick={() => setPhase('desktop')}
          className="fixed bottom-4 right-4 z-[9999] px-3 py-1.5 rounded border border-white/25 bg-black/40
                     text-[12px] text-white/70 hover:text-white hover:bg-white/15 transition-colors"
        >
          Skip intro{phase !== 'bios' ? ' (Esc)' : ''} →
        </button>
      )}
      <MobileLayer />
      <PlainSummary />
    </main>
  )
}

// The desktop only exists after the boot sequence runs in a browser, so the
// same content is also rendered as plain, visually-hidden HTML. It ships in the
// prerendered page for search engines, link previews and screen readers.
function PlainSummary() {
  const { profile, experience, education, skills } = portfolio
  return (
    <section className="sr-only">
      <h1>
        {profile.name} — {profile.role}
      </h1>
      <p>{profile.tagline}</p>
      <p>{profile.bio}</p>
      <h2>Projects</h2>
      <ul>
        {PROJECTS.map((p) => (
          <li key={p.id}>
            <h3>{p.title}</h3>
            <p>
              {p.description} {p.detail}
            </p>
            <p>{p.tech.join(', ')}</p>
            {p.url && <a href={p.url}>{p.name} on GitHub</a>}
          </li>
        ))}
      </ul>
      <h2>Experience</h2>
      {experience.map((e) => (
        <div key={e.id}>
          <h3>
            {e.role}, {e.company}
          </h3>
          <ul>
            {e.description.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      ))}
      <h2>Education</h2>
      <ul>
        {education.map((e) => (
          <li key={e.id}>
            {e.degree}, {e.school} ({e.date})
          </li>
        ))}
      </ul>
      <h2>Skills</h2>
      <p>{skills.join(', ')}</p>
      <h2>Contact</h2>
      <a href={`mailto:${profile.social.email}`}>{profile.social.email}</a>
      <a href={profile.social.github}>GitHub</a>
      <a href={profile.social.linkedin}>LinkedIn</a>
      <a href="/resume.pdf">Résumé (PDF)</a>
    </section>
  )
}

// "Starting Windows" boot screen. The video is only the glowing flag (no text),
// so we overlay "Starting Windows" + the copyright. Muted guarantees autoplay
// (video has no audio); plays to completion. The text fades in as the flag forms
// and fades back out as the flag fades, so they disappear together.
function BootVideo({ onEnd }: { onEnd: () => void }) {
  const done = useRef(false)
  const [textVisible, setTextVisible] = useState(false)
  const finish = useCallback(() => {
    if (done.current) return
    done.current = true
    onEnd()
  }, [onEnd])

  useEffect(() => {
    const end = setTimeout(finish, 13000) // video is ~11.75s
    const fadeIn = setTimeout(() => setTextVisible(true), 2200) // flag forming
    const fadeOut = setTimeout(() => setTextVisible(false), 9300) // flag fading out
    return () => {
      clearTimeout(end)
      clearTimeout(fadeIn)
      clearTimeout(fadeOut)
    }
  }, [finish])

  const fade = `transition-opacity duration-[1500ms] ${textVisible ? 'opacity-100' : 'opacity-0'}`

  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        src="/win7/boot/boot.mp4"
        autoPlay
        muted
        playsInline
        onEnded={finish}
        className="w-[240px] max-w-[55vw] h-auto"
      />
      <div className={`-mt-3 text-[26px] font-light tracking-wide text-white/90 ${fade}`}>
        Starting Windows
      </div>
      <p className={`absolute bottom-[6%] text-[13px] tracking-wide text-white/45 ${fade}`}>
        © Microsoft Corporation
      </p>
    </div>
  )
}
