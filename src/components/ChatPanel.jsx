import React, { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'

const SUGGESTIONS = [
  "How do I get from Khanna Pul to NUST?",
  "Which routes go through Faizabad?",
  "Show me FR-01 route info",
  "What's the last bus from H-9?",
]

export default function ChatPanel({ onRouteHighlight, isSidebar = false }) {
  const [open, setOpen] = useState(!isSidebar)
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your CDA Bus Transit assistant. Ask me about routes, schedules, or plan your trip! 🚌" },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef(null)
  const inputRef = useRef(null)

  const scroll = useCallback(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [])
  useEffect(scroll, [messages, scroll])
  useEffect(() => { if (open || isSidebar) inputRef.current?.focus() }, [open, isSidebar])

  const send = async (text) => {
    const msg = (text ?? input).trim()
    if (!msg || loading) return

    const userMsg = { role: 'user', content: msg }
    setMessages(p => [...p, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, history: messages.slice(-10) }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      
      const data = await res.json()
      
      if (data.error) {
        console.error(`[TransitAI Error] ${data.error}:`, data.error_detail)
        setMessages(p => [...p, { role: 'assistant', content: data.reply, isError: true }])
      } else {
        setMessages(p => [...p, { role: 'assistant', content: data.reply }])
        if (data.route_highlights?.length && onRouteHighlight) {
          onRouteHighlight(data.route_highlights[0])
        }
      }
    } catch (err) {
      console.error("[TransitAI Connection Error]:", err)
      setMessages(p => [...p, {
        role: 'assistant',
        content: 'Could not reach the server. Make sure the backend is running and your API key is valid.',
        isError: true
      }])
    } finally {
      setLoading(false)
    }
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const resetChat = () => {
    setMessages([
      { role: 'assistant', content: "Hi! I'm your CDA Bus Transit assistant. Ask me about routes, schedules, or plan your trip! 🚌" },
    ])
    setInput('')
  }

  /* ── Render ──────────────────────────────────────────────────────────── */
  const content = (
    <div className={`chat-panel ${isSidebar ? 'is-sidebar' : ''}`}>
      {/* Header — floating mode */}
      {!isSidebar && (
        <div className="chat-header">
          <div className="chat-header-left">
            <span className="chat-avatar">🚌</span>
            <div>
              <div className="chat-title">Trip Planner</div>
              <div className="chat-status">
                <span className="chat-dot" />
                Powered by Gemini
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={resetChat} className="chat-close" title="New Chat">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
            </button>
            <button onClick={() => setOpen(false)} className="chat-close" title="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </div>
      )}

      {/* Header — sidebar mode */}
      {isSidebar && (
        <div className="chat-sidebar-header">
          <div className="chat-status" style={{ margin: 0 }}>
            <span className="chat-dot" />
            Powered by Gemini
          </div>
          <button onClick={resetChat} className="chat-new-btn" title="New Chat">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
            New Chat
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="chat-messages">
        {messages.map((m, i) => (
          <motion.div
            key={i}
            className={`chat-bubble ${m.role}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div 
              className="chat-bubble-text"
              style={m.isError ? { border: '1px solid rgba(253, 29, 29, 0.4)', background: 'rgba(253, 29, 29, 0.05)' } : {}}
            >
              {m.role === 'assistant' ? (
                <ReactMarkdown>{m.content}</ReactMarkdown>
              ) : (
                m.content
              )}
            </div>
          </motion.div>
        ))}

        {loading && (
          <motion.div className="chat-bubble assistant" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="typing">
              <span /><span /><span />
            </div>
          </motion.div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggestion chips — only when conversation is fresh */}
      {messages.length <= 1 && (
        <div className="chat-chips">
          {SUGGESTIONS.map((q, i) => (
            <button key={i} className="chat-chip" onClick={() => send(q)}>{q}</button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="chat-input-bar">
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Ask about routes, stops, schedules…"
          className="chat-input"
          disabled={loading}
        />
        <button
          onClick={() => send()}
          disabled={!input.trim() || loading}
          className="chat-send"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
        </button>
      </div>
    </div>
  )

  if (isSidebar) return content

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            onClick={() => setOpen(true)}
            className="chat-toggle"
            initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
            whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            title="Open Trip Planner"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1000 }}
          >
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

