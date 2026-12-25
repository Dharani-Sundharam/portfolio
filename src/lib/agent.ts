'use client'

import { useCallback, useState } from 'react'

// The assistant is served by src/app/api/chat/route.ts. It is switched on at
// build time when GROQ_API_KEY is set (next.config.ts); otherwise it is hidden.
export const AGENT_URL = '/api/chat'
export const agentEnabled = process.env.NEXT_PUBLIC_AGENT_ENABLED === '1'

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

// Conversation state shared by the desktop Messenger window and the phone page.
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const send = useCallback(
    async (text: string) => {
      const content = text.trim().slice(0, 1000)
      if (!content || busy) return
      const next: ChatMessage[] = [...messages, { role: 'user', content }]
      setMessages(next)
      setBusy(true)
      setError(null)
      try {
        const res = await fetch(AGENT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: next.slice(-12) }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || typeof data.reply !== 'string') {
          throw new Error(typeof data.error === 'string' ? data.error : 'The message could not be delivered.')
        }
        setMessages([...next, { role: 'assistant', content: data.reply }])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'The message could not be delivered.')
      } finally {
        setBusy(false)
      }
    },
    [messages, busy],
  )

  return { messages, busy, error, send }
}
