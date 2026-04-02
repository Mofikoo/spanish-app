'use client'

import { useState, useRef, useEffect } from 'react'
import SpanishKeys from '@/components/SpanishKeys'
import { saveExercise, saveVocabulary, updateProgress, getProgress } from '@/lib/db'
type Message = {
  role: 'user' | 'assistant'
  content: string
}

export default function Dialogue() {
  const [level, setLevel] = useState(3)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function insertChar(char: string) {
    const el = inputRef.current
    if (!el) return
    const start = el.selectionStart ?? input.length
    const end = el.selectionEnd ?? input.length
    const newVal = input.slice(0, start) + char + input.slice(end)
    setInput(newVal)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + 1, start + 1)
    }, 0)
  }

  async function sendMessage(text?: string) {
  const msg = (text ?? input).trim()
  if (!msg || loading) return
  setInput('')
  setMessages(prev => [...prev, { role: 'user', content: msg }])
  setLoading(true)

  const res = await fetch('/api/dialogue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, userMessage: msg })
  })

  const data = await res.json()
  const reply = data.reply
  setMessages(prev => [...prev, { role: 'assistant', content: reply }])
  setLoading(false)

 // Charger le niveau au premier message
  if (messages.length === 0) {
    const progress = await getProgress('dialogue')
    if (progress) setLevel(progress.level)
  }

  const newLevel = Math.min(level + 1, 10)
  setLevel(newLevel)

  await updateProgress('dialogue', true, newLevel)
  await saveExercise({
    module: 'dialogue',
    level,
    correct: true,
  })

  // Extraire et sauvegarder le vocabulaire du feedback
  if (data.vocabulary?.length > 0) {
    await saveVocabulary(data.vocabulary.map((v: any) => ({ ...v, source: 'dialogue' })))
  }
}

  function parseReply(content: string) {
    const parts = content.split('---')
    return {
      spanish: parts[0]?.trim() ?? content,
      feedback: parts[1]?.trim() ?? null
    }
  }

  const suggestions = ['¡Hola! ¿Cómo estás?', '¿De dónde eres?', 'Quiero practicar español']

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>💬 Dialogue IA</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>Conversation libre en espagnol avec correction automatique</p>
      </div>

      {/* Chat container */}
      <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden' }}>

        {/* Messages */}
        <div style={{ height: '480px', overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {messages.length === 0 && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '12px' }}>
              <div style={{ fontSize: '48px' }}>🇪🇸</div>
              <p style={{ fontWeight: '600', color: '#374151', fontSize: '18px', margin: 0 }}>¡Empieza a hablar!</p>
              <p style={{ color: '#9ca3af', fontSize: '14px', margin: 0 }}>Écris en espagnol et l'IA te corrigera automatiquement</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginTop: '8px' }}>
                {suggestions.map(s => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    style={{ fontSize: '13px', background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', padding: '6px 14px', borderRadius: '999px', cursor: 'pointer' }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => {
            if (msg.role === 'user') {
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <div style={{ background: '#22c55e', color: 'white', padding: '10px 16px', borderRadius: '18px', borderTopRightRadius: '4px', maxWidth: '70%', fontSize: '15px', lineHeight: '1.5' }}>
                    {msg.content}
                  </div>
                </div>
              )
            }
            const { spanish, feedback } = parseReply(msg.content)
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
                <div style={{ background: '#f3f4f6', color: '#1f2937', padding: '10px 16px', borderRadius: '18px', borderTopLeftRadius: '4px', maxWidth: '70%', fontSize: '15px', lineHeight: '1.5' }}>
                  {spanish}
                </div>
                {feedback && (
                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '12px 16px', maxWidth: '70%', fontSize: '13px', color: '#1e40af' }}>
                    <p style={{ fontWeight: '600', marginBottom: '4px', margin: '0 0 6px 0' }}>📝 Feedback</p>
                    <p style={{ margin: 0, whiteSpace: 'pre-line', lineHeight: '1.6' }}>{feedback}</p>
                  </div>
                )}
              </div>
            )
          })}

          {loading && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div style={{ background: '#f3f4f6', padding: '12px 16px', borderRadius: '18px', borderTopLeftRadius: '4px' }}>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[0, 150, 300].map(delay => (
                    <span key={delay} style={{ width: '8px', height: '8px', background: '#9ca3af', borderRadius: '50%', display: 'inline-block', animation: 'bounce 1s infinite', animationDelay: `${delay}ms` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Spanish keys */}
        <div style={{ borderTop: '1px solid #f3f4f6', padding: '12px 16px 8px' }}>
          <SpanishKeys onInsert={insertChar} />
        </div>

        {/* Input bar */}
        <div style={{ padding: '12px 16px', display: 'flex', gap: '10px' }}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
            placeholder="Escribe en español..."
            style={{ flex: 1, border: '1px solid #e5e7eb', borderRadius: '12px', padding: '10px 16px', fontSize: '15px', outline: 'none', color: '#1f2937' }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            style={{
              background: input.trim() && !loading ? '#22c55e' : '#e5e7eb',
              color: input.trim() && !loading ? 'white' : '#9ca3af',
              border: 'none', borderRadius: '12px', padding: '10px 20px',
              fontWeight: '600', fontSize: '15px', cursor: input.trim() && !loading ? 'pointer' : 'default',
              transition: 'all 0.2s'
            }}
          >
            Envoyer
          </button>
        </div>
      </div>

      <style>{`@keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }`}</style>
    </div>
  )
}