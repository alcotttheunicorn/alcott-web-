'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Bot, Send, Sparkles } from 'lucide-react'
import { CARD } from '@/components/dashboard/ui'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { getAssistantStatus, sendAssistantMessage, type AssistantMessage } from '@/lib/api/assistant-api'

const STORAGE_KEY = 'alcott-assistant-chat'
const SUGGESTIONS = ['Where is my latest shipment?', 'What can I ship to the UK?', 'How do I get a freight quote?', 'How is customs duty worked out?']
const GREETING: AssistantMessage = {
  role: 'assistant',
  content: "Hi! I'm the Alcott assistant. Ask me about your shipments, quotes, wallet, or what you can ship.",
}

// Light formatting for replies: paragraphs, bullet lines and **bold**.
function Reply({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/)
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : <span key={i}>{part}</span>,
    )
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        const lines = block.split('\n')
        if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-4">
              {lines.map((l, j) => <li key={j}>{bold(l.replace(/^\s*[-•*]\s+/, ''))}</li>)}
            </ul>
          )
        }
        return <p key={i}>{lines.map((l, j) => <span key={j}>{j > 0 && <br />}{bold(l)}</span>)}</p>
      })}
    </div>
  )
}

export function AssistantCard() {
  const status = useQuery({ queryKey: ['assistant-status'], queryFn: getAssistantStatus, staleTime: 5 * 60_000, retry: false })
  const [messages, setMessages] = useState<AssistantMessage[]>([GREETING])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [handedOver, setHandedOver] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  // Keep the chat for this browser tab only, so a refresh doesn't lose it.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY)
      if (saved) setMessages(JSON.parse(saved))
    } catch {
      /* storage unavailable */
    }
  }, [])
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)))
    } catch {
      /* storage unavailable */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || sending) return
    const next = [...messages, { role: 'user' as const, content }]
    setMessages(next)
    setInput('')
    setError(null)
    setSending(true)
    try {
      // The server skips the greeting and any other assistant turn before the first question.
      const result = await sendAssistantMessage(next.slice(-20))
      setMessages((m) => [...m, { role: 'assistant', content: result.reply }])
      if (result.handed_over_ticket_id) setHandedOver(true)
    } catch (e) {
      setError(apiErrorMessage(e, "Sorry, I couldn't answer just now. Please try again."))
    } finally {
      setSending(false)
    }
  }

  const available = status.data?.available === true
  const onlyGreeting = messages.length === 1

  return (
    <section className={`${CARD} flex flex-col overflow-hidden`} aria-labelledby="assistant">
      <div className="relative flex items-center gap-3 overflow-hidden bg-gradient-to-r from-[#3D47F2] to-[#2A2FC4] px-5 py-4 text-white">
        <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full border-[8px] border-[#E5332A]/80" aria-hidden="true" />
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15"><Bot size={18} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h2 id="assistant" className="font-bold">Alcott assistant</h2>
          <p className="flex items-center gap-1 text-xs text-[#DDE0FF]">
            {available ? <><Sparkles size={12} aria-hidden="true" /> Instant answers, 24/7</> : 'Coming soon'}
          </p>
        </div>
        {available && !onlyGreeting && (
          <button
            type="button"
            onClick={() => { setMessages([GREETING]); setHandedOver(false); setError(null) }}
            className="relative rounded-full bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25"
          >
            New chat
          </button>
        )}
      </div>

      {!available ? (
        <div className="space-y-4 p-5">
          <p className="text-[15px] leading-relaxed text-[#3A4654]">
            Soon you&apos;ll be able to ask about your quotes, tracking and charges here and get an instant answer.
          </p>
          <p className="text-[15px] leading-relaxed text-[#3A4654]">Until then, our team is a message away.</p>
          <SupportLinks />
        </div>
      ) : (
        <>
          <div ref={listRef} className="max-h-[420px] min-h-[220px] flex-1 space-y-3 overflow-y-auto bg-[#F8F9FF] p-4" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed ${
                    m.role === 'user' ? 'rounded-br-md bg-[#3D47F2] text-white' : 'rounded-bl-md border border-[#E6E8EE] bg-white text-[#14202E]'
                  }`}
                >
                  {m.role === 'assistant' ? <Reply text={m.content} /> : m.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="flex gap-1 rounded-2xl rounded-bl-md border border-[#E6E8EE] bg-white px-4 py-3" aria-label="Assistant is typing">
                  {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-[#3D47F2]" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              </div>
            )}
            {onlyGreeting && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-[#C9CCFF] bg-white px-3 py-1.5 text-xs font-semibold text-[#3D47F2] hover:bg-[#EEF0FF]">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          {error && <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700">{error}</p>}
          {handedOver && (
            <p className="border-t border-emerald-100 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
              Passed to our team. <Link href="/inbox" className="font-bold underline">See it in your Inbox</Link>.
            </p>
          )}
          <form
            className="flex items-center gap-2 border-t border-[#E6E8EE] p-3"
            onSubmit={(e) => { e.preventDefault(); send(input) }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              placeholder="Ask about a shipment, quote or item…"
              aria-label="Message the Alcott assistant"
              className="h-11 min-w-0 flex-1 rounded-full border border-[#DDE0EA] px-4 text-sm outline-none focus:border-[#3D47F2]"
            />
            <button type="submit" disabled={sending || !input.trim()} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E5332A] text-white hover:bg-[#C9241C] disabled:opacity-40">
              <Send size={17} aria-hidden="true" />
            </button>
          </form>
          <p className="px-4 pb-3 text-[11px] text-[#5B6675]">
            AI answers can be wrong. For bookings, prices and refunds, our team confirms. <Link href="/inbox" className="font-semibold text-[#3D47F2]">Message support</Link>
          </p>
        </>
      )}
    </section>
  )
}

function SupportLinks() {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Link href="/inbox" className="flex h-11 items-center justify-center rounded-full border border-[#3D47F2] text-sm font-bold text-[#3D47F2] hover:bg-[#F3F5FF]">Message support</Link>
      <a href="https://wa.me/2349060007571" target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[#25D366] text-sm font-bold text-white hover:bg-[#1EBE5A]">WhatsApp us</a>
    </div>
  )
}
