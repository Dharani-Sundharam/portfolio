'use client'

import { useEffect, useRef, useState } from 'react'
import portfolio from '@/data/portfolio.json'
import { useChat } from '@/lib/agent'

const FIRST_NAME = portfolio.profile.name.split(' ')[0]

// A Windows Live Messenger-style conversation window with the portfolio assistant.
export default function Messenger() {
  const { messages, busy, error, send } = useChat()
  const [draft, setDraft] = useState('')
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, busy, error])

  const submit = () => {
    if (!draft.trim() || busy) return
    send(draft)
    setDraft('')
  }

  return (
    <div className="absolute inset-0 flex flex-col bg-[#eaf3fb] font-win7 text-[12px] text-black">
      {/* contact header */}
      <div className="flex items-center gap-2.5 px-3 py-2 border-b border-[#b9cde0] bg-gradient-to-b from-[#f7fbff] to-[#dbe9f6]">
        <div className="p-[3px] rounded-[3px] bg-gradient-to-b from-[#c4ec8c] to-[#6bb52d] border border-[#5a9a22]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={portfolio.profile.avatar} alt="" className="w-10 h-10 object-cover bg-white" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] truncate">{FIRST_NAME}&rsquo;s assistant</div>
          <div className="text-[11px] text-[#5a6b7b] truncate">Available — ask about projects, skills or experience</div>
        </div>
      </div>

      {/* conversation */}
      <div ref={logRef} className="flex-1 overflow-auto bg-white border-b border-[#b9cde0] px-3 py-2 select-text">
        <div className="text-[11px] text-[#7a7a7a] pb-2 mb-2 border-b border-[#ececec]">
          This is an automated assistant. It answers from what is published on this site and can be wrong.
          For anything important, email {portfolio.profile.social.email}.
        </div>
        {messages.map((m, i) => (
          <div key={i} className="mb-2">
            <div className="text-[#7a7a7a]">{m.role === 'user' ? 'You say:' : `${FIRST_NAME}'s assistant says:`}</div>
            <div className="pl-3 whitespace-pre-wrap leading-snug">{m.content}</div>
          </div>
        ))}
        {busy && <div className="text-[11px] text-[#7a7a7a]">{FIRST_NAME}&rsquo;s assistant is typing…</div>}
        {error && <div className="text-[11px] text-[#a40000]">{error}</div>}
      </div>

      {/* compose */}
      <div className="flex items-end gap-2 p-2 bg-[#eaf3fb]">
        <textarea
          value={draft}
          autoFocus
          maxLength={1000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          className="flex-1 h-[52px] resize-none border border-[#abadb3] bg-white p-1.5 text-[12px] outline-none focus:border-[#3d7bad]"
        />
        <div className="win7">
          <button onClick={submit} disabled={busy || !draft.trim()}>
            Send
          </button>
        </div>
      </div>
    </div>
  )
}
