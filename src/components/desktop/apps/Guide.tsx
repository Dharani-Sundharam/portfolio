'use client'

const TIPS: { icon: string; title: string; body: string }[] = [
  { icon: '/win7/icons/folder.png', title: 'Projects', body: 'Double-click the Projects folder — each one opens a writeup, a photo walkthrough, and its live GitHub README.' },
  { icon: '/win7/icons/control-panel.png', title: 'Skills', body: 'Open the Skills icon (Control Panel) for my abilities, background, and achievements.' },
  { icon: '/win7/icons/pdf.png', title: 'Dharani_CV', body: 'Opens my résumé — you can download it from the toolbar or by right-clicking the icon.' },
  { icon: '/win7/icons/cmd.png', title: 'Command Prompt', body: 'A real shell with working commands — type help, projects, or neofetch.' },
  { icon: '/win7/icons/internet-explorer.png', title: 'Internet', body: 'A little browser with my pages, my feed, and Google search.' },
  { icon: '/win7/icons/github.png', title: 'GitHub . LinkedIn . Mail', body: 'The desktop shortcuts jump straight to my profiles.' },
]

export default function Guide() {
  return (
    <div className="absolute inset-0 overflow-auto bg-gradient-to-br from-[#fffef5] to-[#fff8e7] font-win7 text-slate-800 p-5">
      <h1 className="text-[18px] font-bold text-slate-800">Welcome to DharaniOS</h1>
      <p className="mt-1 text-[13px] text-slate-500">
        This desktop <i>is</i> my portfolio. Here is how to explore it:
      </p>

      <ul className="mt-3 space-y-3">
        {TIPS.map((t) => (
          <li key={t.title} className="flex gap-3 p-2 rounded-lg hover:bg-amber-50/60 transition-colors">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.icon} alt="" className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <div className="text-[13px] font-semibold text-slate-700">{t.title}</div>
              <div className="text-[12px] text-slate-500 leading-snug">{t.body}</div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4 pt-3 border-t border-amber-200/60 text-[12px] text-slate-500">
        Tip: right-click the desktop to make files, drag icons anywhere, and when you are done —
        <b> Shut Down</b> from the Start menu.
      </div>
    </div>
  )
}
