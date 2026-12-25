'use client'

import { useState } from 'react'
import portfolio from '@/data/portfolio.json'
import { PROJECTS, type Project } from '@/data/allProjects'

const P = portfolio as typeof portfolio

type Section = 'system' | 'skills' | 'achievements'

// Each skill is matched against the tech lists of the projects, so the page
// shows where a skill was actually used instead of a self-assigned score.
const SKILLS: { name: string; area: string; match: string[] }[] = [
  { name: 'Verilog / RTL design', area: 'Digital design', match: ['verilog', 'rtl', 'vhdl'] },
  { name: 'FPGA', area: 'Digital design', match: ['fpga', 'zynq', 'vivado', 'gowin', 'tang nano'] },
  { name: 'Embedded C / C++', area: 'Embedded', match: ['c++', 'c/c++', 'c / c++', 'esp32', 'stm32'] },
  { name: 'ESP32 / STM32', area: 'Embedded', match: ['esp32', 'esp-now', 'stm32'] },
  { name: 'Raspberry Pi / Arduino', area: 'Embedded', match: ['raspberry', 'arduino'] },
  { name: 'DSP and audio', area: 'Embedded', match: ['dsp', 'i2s', 'audio'] },
  { name: 'PCB and circuit design', area: 'Hardware', match: ['pcb', 'circuit', 'analog'] },
  { name: 'Fusion 360 / CAD', area: 'Hardware', match: ['fusion', 'cad'] },
  { name: 'ROS', area: 'Robotics', match: ['ros'] },
  { name: 'LiDAR and SLAM', area: 'Robotics', match: ['lidar', 'slam', 'sensor fusion'] },
  { name: 'Computer vision / ML', area: 'Robotics', match: ['mobilenet', 'opencv', 'vision', 'ov2640'] },
  { name: 'Python', area: 'Software', match: ['python', 'flask'] },
  { name: 'React / Next.js / TypeScript', area: 'Software', match: ['react', 'next', 'typescript'] },
  { name: 'Java', area: 'Software', match: ['java'] },
  { name: 'Linux, Docker, AWS', area: 'Software', match: ['linux', 'docker', 'aws'] },
  { name: 'Penetration testing / CTF', area: 'Security', match: ['ctf', 'pentest', 'security'] },
  { name: 'Network security', area: 'Security', match: ['network security'] },
]

// Whole-token match so "java" doesn't hit JavaScript and "ros" doesn't hit "microsoft".
function usedIn(match: string[]): Project[] {
  return PROJECTS.filter((p) => {
    const tokens = [p.language, ...p.tech].map((t) => t.toLowerCase())
    return match.some((m) => tokens.some((t) => t === m || t.split(/[\s/,()-]+/).includes(m) || (m.length > 4 && t.includes(m))))
  })
}

const ACHIEVEMENTS = [
  { icon: '/win7/icons/control-panel.png', title: 'Top 10 CTF Player - India', desc: 'National-level Capture-The-Flag competitions' },
  { icon: '/win7/icons/computer.png', title: 'Top 100 Global - Hack The Box', desc: 'Offensive-security global ranking' },
  { icon: '/win7/icons/folder.png', title: '4th / 48 - Tantrotsav Hackathon', desc: '48-hour FPGA build (Fibonacci VGA generator)' },
]

const NAV: { id: Section; label: string }[] = [
  { id: 'system', label: 'System & About' },
  { id: 'skills', label: 'Abilities (Skills)' },
  { id: 'achievements', label: 'Achievements' },
]

export default function ControlPanel({ onOpenProject }: { onOpenProject?: (p: Project) => void }) {
  const [section, setSection] = useState<Section>('skills')
  const here = NAV.find((n) => n.id === section)?.label ?? ''

  return (
    <div className="absolute inset-0 flex flex-col bg-white font-win7 text-slate-800">
      {/* address / breadcrumb bar */}
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b border-slate-200 bg-gradient-to-b from-white to-slate-50 text-[12px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/win7/icons/control-panel.png" alt="" className="w-4 h-4" />
        <span className="text-slate-400">Control Panel ▸</span>
        <span className="font-medium text-slate-700">{here}</span>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* left nav */}
        <nav className="w-48 shrink-0 bg-gradient-to-b from-[#f3f7fc] to-[#eaf0f6] border-r border-slate-200 p-2 text-[12px]">
          <div className="px-1.5 pb-1 mb-1 font-semibold text-sky-800 border-b border-slate-200 flex items-center gap-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/win7/icons/control-panel.png" alt="" className="w-4 h-4" />
            Control Panel Home
          </div>
          {NAV.map((n) => (
            <a
              key={n.id}
              tabIndex={0}
              onClick={() => setSection(n.id)}
              onKeyDown={(e) => e.key === 'Enter' && setSection(n.id)}
              className={`block px-1.5 py-1 cursor-pointer hover:underline ${
                section === n.id ? 'text-black font-semibold' : 'text-[#0066cc]'
              }`}
            >
              {n.label}
            </a>
          ))}
        </nav>

        {/* main content */}
        <div className="flex-1 overflow-auto p-4">
          {section === 'system' && <SystemPage />}
          {section === 'skills' && <SkillsPage onOpenProject={onOpenProject} />}
          {section === 'achievements' && <AchievementsPage />}
        </div>
      </div>
    </div>
  )
}

function SystemPage() {
  const exp = P.experience[0]
  return (
    <div>
      <h2 className="text-[15px] text-sky-800 font-medium mb-3">
        View basic information about DharaniOS
      </h2>

      {/* Windows edition */}
      <div className="mb-4 p-3 rounded-lg bg-gradient-to-br from-sky-50 to-white border border-sky-100">
        <div className="text-[12px] text-slate-500 mb-1 tracking-wide uppercase">DharaniOS edition</div>
        <div className="text-[18px] font-bold text-slate-900">DharaniOS 7 Ultimate</div>
        <div className="text-[12px] text-slate-600">{P.profile.role}</div>
        <div className="text-[12px] text-slate-500 italic mt-1 border-t border-sky-100 pt-1 mt-1">{P.profile.tagline}</div>
      </div>

      {/* System block */}
      <div className="flex gap-4 p-3 rounded-lg border border-slate-200 bg-gradient-to-b from-white to-slate-50 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={P.profile.avatar}
          alt={P.profile.name}
          className="w-24 h-24 rounded-lg object-cover border-2 border-slate-200 shadow-sm shrink-0"
        />
        <dl className="text-[12px] grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 content-start">
          <dt className="text-slate-500">Name:</dt>
          <dd className="font-medium text-slate-800">{P.profile.name}</dd>
          <dt className="text-slate-500">Education:</dt>
          <dd>
            {P.education.map((e) => (
              <div key={e.id}>
                {e.degree} <span className="text-slate-500">— {e.school} ({e.date})</span>
              </div>
            ))}
          </dd>
          <dt className="text-slate-500">Experience:</dt>
          <dd>
            {exp.role} <span className="text-slate-500">@ {exp.company}</span>
          </dd>
          <dt className="text-slate-500">Email:</dt>
          <dd>
            <a href={`mailto:${P.profile.social.email}`} className="text-sky-700 hover:underline font-medium">
              {P.profile.social.email}
            </a>
          </dd>
        </dl>
      </div>

      {/* About / bio */}
      <div className="mt-3 p-3 rounded-lg border border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="text-[12px] text-slate-500 mb-1.5 font-medium">About</div>
        <p className="text-[13px] leading-relaxed text-slate-700">{P.profile.bio}</p>
      </div>
    </div>
  )
}

function SkillsPage({ onOpenProject }: { onOpenProject?: (p: Project) => void }) {
  const th = 'text-left font-normal px-2 py-[3px] border-r border-[#e3e7ec] text-[#4c607a]'
  return (
    <div>
      <h2 className="text-[16px] text-[#1e395b] mb-0.5">Abilities</h2>
      <p className="text-[12px] text-[#444] mb-3">
        What I work with, and the projects where each one was used. Click a project to open it.
      </p>

      <table className="w-full border-collapse text-[12px] table-fixed">
        <thead>
          <tr className="bg-gradient-to-b from-white to-[#f2f4f7] border-y border-[#d5dbe3]">
            <th className={th}>Name</th>
            <th className={th}>Area</th>
            <th className={`${th} border-r-0`}>Used in</th>
          </tr>
        </thead>
        <tbody>
          {SKILLS.map((s) => {
            const projects = usedIn(s.match)
            return (
              <tr key={s.name} className="align-top hover:bg-[#e8f2fd]">
                <td className="px-2 py-[5px] whitespace-nowrap">{s.name}</td>
                <td className="px-2 py-[5px] whitespace-nowrap text-[#6d6d6d]">{s.area}</td>
                <td className="px-2 py-[5px] whitespace-normal">
                  {projects.length === 0 && <span className="text-[#6d6d6d]">No public project yet</span>}
                  {projects.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && ', '}
                      <a
                                  tabIndex={0}
                        onClick={() => onOpenProject?.(p)}
                        onKeyDown={(e) => e.key === 'Enter' && onOpenProject?.(p)}
                        className="text-[#0066cc] cursor-pointer hover:underline"
                      >
                        {p.name}
                      </a>
                    </span>
                  ))}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-[#6d6d6d]">{SKILLS.length} items</p>
    </div>
  )
}

function AchievementsPage() {
  return (
    <div>
      <h2 className="text-[15px] text-sky-800 font-medium mb-3">Achievements &amp; recognition</h2>
      <div className="space-y-2.5">
        {ACHIEVEMENTS.map((a) => (
          <div
            key={a.title}
            className="flex items-start gap-3 p-2.5 rounded-lg border border-slate-200 bg-gradient-to-b from-white to-slate-50 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-shadow"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.icon} alt="" className="w-8 h-8 shrink-0" />
            <div>
              <div className="text-[13px] font-semibold text-slate-800">{a.title}</div>
              <div className="text-[12px] text-slate-500">{a.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
