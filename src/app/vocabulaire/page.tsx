'use client'

import { useState, useEffect } from 'react'
import { getVocabulary } from '@/lib/db'

type Word = {
  id: string
  spanish: string
  french: string
  source: string
  seen: number
}

type Mode = 'browse' | 'flashcard' | 'test'

const SOURCE_COLORS: Record<string, { bg: string; color: string }> = {
  conjugaison: { bg: '#fff7ed', color: '#f97316' },
  dialogue: { bg: '#f0fdf4', color: '#22c55e' },
  lacunes: { bg: '#eff6ff', color: '#3b82f6' },
}

const MODES = [
  { key: 'browse', label: '📖 Parcourir' },
  { key: 'flashcard', label: '🃏 Flashcards' },
  { key: 'test', label: '✍️ Test' },
]

const FILTERS = ['tous', 'conjugaison', 'dialogue', 'lacunes']

export default function Vocabulaire() {
  const [words, setWords] = useState<Word[]>([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<Mode>('browse')
  const [filter, setFilter] = useState('tous')
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [testAnswer, setTestAnswer] = useState('')
  const [testResult, setTestResult] = useState<'correct' | 'incorrect' | null>(null)
  const [testStats, setTestStats] = useState({ correct: 0, total: 0 })

  useEffect(() => {
    async function load() {
      const data = await getVocabulary()
      setWords(data)
      setLoading(false)
    }
    load()
  }, [])

  const filtered = filter === 'tous' ? words : words.filter(w => w.source === filter)
  const currentCard = filtered[cardIndex % Math.max(filtered.length, 1)]

  function normalize(s: string) {
    return s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  }

  function nextCard() {
    setCardIndex(i => (i + 1) % filtered.length)
    setFlipped(false)
    setTestAnswer('')
    setTestResult(null)
  }

  function prevCard() {
    setCardIndex(i => (i - 1 + filtered.length) % filtered.length)
    setFlipped(false)
    setTestAnswer('')
    setTestResult(null)
  }

  function checkTest() {
    if (!testAnswer.trim() || !currentCard) return
    const isCorrect = normalize(testAnswer) === normalize(currentCard.spanish)
    setTestResult(isCorrect ? 'correct' : 'incorrect')
    setTestStats(prev => ({ correct: prev.correct + (isCorrect ? 1 : 0), total: prev.total + 1 }))
  }

  if (loading) {
    return (
      <div style={{ maxWidth: '720px', margin: '0 auto', textAlign: 'center', paddingTop: '80px' }}>
        <div style={{ fontSize: '36px', marginBottom: '12px' }}>📚</div>
        <p style={{ color: '#9ca3af' }}>Chargement du vocabulaire...</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>📚 Vocabulaire</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>
          {words.length} mot{words.length > 1 ? 's' : ''} enregistré{words.length > 1 ? 's' : ''}
        </p>
      </div>

      {words.length === 0 ? (
        <div style={{ background: 'white', borderRadius: '16px', border: '2px dashed #e5e7eb', padding: '64px', textAlign: 'center' }}>
          <p style={{ fontSize: '36px', marginBottom: '12px' }}>🌱</p>
          <p style={{ fontWeight: '600', color: '#374151', marginBottom: '8px' }}>Aucun mot encore !</p>
          <p style={{ color: '#9ca3af', fontSize: '14px' }}>Fais des exercices de conjugaison, lacunes ou dialogue pour alimenter ton vocabulaire automatiquement.</p>
        </div>
      ) : (
        <>
          {/* Mode selector */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            {MODES.map(m => (
              <button
                key={m.key}
                onClick={() => { setMode(m.key as Mode); setCardIndex(0); setFlipped(false); setTestAnswer(''); setTestResult(null) }}
                style={{
                  flex: 1, padding: '10px', borderRadius: '10px', border: '2px solid',
                  borderColor: mode === m.key ? '#f97316' : '#e5e7eb',
                  background: mode === m.key ? '#fff7ed' : 'white',
                  color: mode === m.key ? '#f97316' : '#6b7280',
                  fontWeight: '600', fontSize: '13px', cursor: 'pointer', transition: 'all 0.15s'
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Filter */}
          <div style={{ display: 'flex', gap: '6px', marginBottom: '20px' }}>
            {FILTERS.map(f => (
              <button
                key={f}
                onClick={() => { setFilter(f); setCardIndex(0) }}
                style={{
                  padding: '5px 12px', borderRadius: '999px', border: '1px solid',
                  borderColor: filter === f ? '#f97316' : '#e5e7eb',
                  background: filter === f ? '#f97316' : 'white',
                  color: filter === f ? 'white' : '#6b7280',
                  fontSize: '12px', fontWeight: '500', cursor: 'pointer', transition: 'all 0.15s',
                  textTransform: 'capitalize'
                }}
              >
                {f} {f !== 'tous' ? `(${words.filter(w => w.source === f).length})` : `(${words.length})`}
              </button>
            ))}
          </div>

          {/* BROWSE */}
          {mode === 'browse' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {filtered.map((word) => (
                <div key={word.id} style={{ background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                    <p style={{ fontSize: '18px', fontWeight: '700', color: '#1f2937', margin: 0 }}>{word.spanish}</p>
                    <span style={{
                      fontSize: '11px', padding: '2px 8px', borderRadius: '999px',
                      background: SOURCE_COLORS[word.source]?.bg ?? '#f3f4f6',
                      color: SOURCE_COLORS[word.source]?.color ?? '#6b7280',
                      fontWeight: '500', flexShrink: 0, marginLeft: '8px'
                    }}>
                      {word.source}
                    </span>
                  </div>
                  <p style={{ fontSize: '14px', color: '#6b7280', margin: '0 0 8px 0' }}>{word.french}</p>
                  <p style={{ fontSize: '11px', color: '#d1d5db', margin: 0 }}>Vu {word.seen}x</p>
                </div>
              ))}
            </div>
          )}

          {/* FLASHCARD */}
          {mode === 'flashcard' && currentCard && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
              <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>
                {(cardIndex % filtered.length) + 1} / {filtered.length}
              </p>
              <div
                onClick={() => setFlipped(!flipped)}
                style={{
                  width: '100%', minHeight: '200px', background: 'white', borderRadius: '20px',
                  border: '2px solid #e5e7eb', display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)', padding: '32px', textAlign: 'center'
                }}
              >
                {!flipped ? (
                  <>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 8px 0' }}>{currentCard.french}</p>
                    <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>Clique pour voir en espagnol</p>
                  </>
                ) : (
                  <>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#f97316', margin: '0 0 12px 0' }}>{currentCard.spanish}</p>
                    <span style={{
                      fontSize: '12px', padding: '3px 10px', borderRadius: '999px',
                      background: SOURCE_COLORS[currentCard.source]?.bg ?? '#f3f4f6',
                      color: SOURCE_COLORS[currentCard.source]?.color ?? '#6b7280'
                    }}>
                      {currentCard.source}
                    </span>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={prevCard} style={{ padding: '10px 24px', borderRadius: '10px', border: '1px solid #e5e7eb', background: 'white', color: '#374151', fontWeight: '600', cursor: 'pointer' }}>
                  ← Précédent
                </button>
                <button onClick={nextCard} style={{ padding: '10px 24px', borderRadius: '10px', background: '#f97316', color: 'white', border: 'none', fontWeight: '600', cursor: 'pointer' }}>
                  Suivant →
                </button>
              </div>
            </div>
          )}

          {/* TEST */}
          {mode === 'test' && currentCard && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>
                  {(cardIndex % filtered.length) + 1} / {filtered.length}
                </p>
                <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>
                  {testStats.total > 0 ? `${Math.round((testStats.correct / testStats.total) * 100)}% correct` : '—'}
                </p>
              </div>
              <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '32px', textAlign: 'center' }}>
                <p style={{ fontSize: '14px', color: '#9ca3af', margin: '0 0 12px 0' }}>Comment dit-on en espagnol ?</p>
                <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>{currentCard.french}</p>
              </div>
              <input
                type="text"
                value={testAnswer}
                onChange={e => setTestAnswer(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !testResult && checkTest()}
                placeholder="Ta réponse en espagnol..."
                disabled={!!testResult}
                style={{ border: '2px solid #e5e7eb', borderRadius: '12px', padding: '12px 16px', fontSize: '16px', outline: 'none', color: '#1f2937' }}
              />
              {testResult && (
                <div style={{ borderRadius: '12px', padding: '16px', background: testResult === 'correct' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${testResult === 'correct' ? '#bbf7d0' : '#fecaca'}` }}>
                  <p style={{ fontWeight: '600', color: testResult === 'correct' ? '#16a34a' : '#dc2626', margin: 0 }}>
                    {testResult === 'correct' ? '✅ Correct !' : `❌ La bonne réponse : ${currentCard.spanish}`}
                  </p>
                </div>
              )}
              {!testResult ? (
                <button onClick={checkTest} disabled={!testAnswer.trim()} style={{ background: '#f97316', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontWeight: '600', fontSize: '15px', cursor: 'pointer' }}>
                  Vérifier
                </button>
              ) : (
                <button onClick={nextCard} style={{ background: '#f97316', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontWeight: '600', fontSize: '15px', cursor: 'pointer' }}>
                  Mot suivant →
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}