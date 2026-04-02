'use client'

import { useState, useRef } from 'react'
import SpanishKeys from '@/components/SpanishKeys'
import { getProgress, updateProgress, saveExercise, saveVocabulary } from '@/lib/db'

type Mode = 'lacune' | 'complet' | 'identification' | 'traduction'
type Result = 'correct' | 'incorrect' | null

const MODES = [
  { key: 'lacune', label: '✏️ Phrase à trou', desc: 'Complète le verbe manquant' },
  { key: 'complet', label: '📋 Conjugaison complète', desc: 'Conjugue toutes les personnes' },
  { key: 'identification', label: '🔍 Identifier le temps', desc: 'Quel temps est utilisé ?' },
  { key: 'traduction', label: '🇫🇷 Traduction', desc: 'Traduis du français vers l\'espagnol' },
]

const TENSES_TABLE = [
  { tense: 'Présent (hablar)', forms: ['hablo', 'hablas', 'habla', 'hablamos', 'habláis', 'hablan'] },
  { tense: 'Prétérit (hablar)', forms: ['hablé', 'hablaste', 'habló', 'hablamos', 'hablasteis', 'hablaron'] },
  { tense: 'Imparfait (hablar)', forms: ['hablaba', 'hablabas', 'hablaba', 'hablábamos', 'hablabais', 'hablaban'] },
  { tense: 'Futur (hablar)', forms: ['hablaré', 'hablarás', 'hablará', 'hablaremos', 'hablaréis', 'hablarán'] },
  { tense: 'Conditionnel (hablar)', forms: ['hablaría', 'hablarías', 'hablaría', 'hablaríamos', 'hablaríais', 'hablarían'] },
  { tense: 'Subjonctif (hablar)', forms: ['hable', 'hables', 'hable', 'hablemos', 'habléis', 'hablen'] },
]

const PERSONS = ['yo', 'tú', 'él/ella', 'nosotros', 'vosotros', 'ellos/ellas']

export default function Conjugaison() {
  const [mode, setMode] = useState<Mode>('lacune')
  const [exercise, setExercise] = useState<any>(null)
  const [result, setResult] = useState<Result>(null)
  const [loading, setLoading] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [showTable, setShowTable] = useState(false)
  const [level, setLevel] = useState(3)
  const [errorHistory, setErrorHistory] = useState<string[]>([])
  const [stats, setStats] = useState({ correct: 0, total: 0 })
  const [feedback, setFeedback] = useState<{ correct_answer: string; explanation: string } | null>(null)

  // Pour lacune et traduction
  const [userAnswer, setUserAnswer] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Pour conjugaison complète
  const [userForms, setUserForms] = useState<Record<string, string>>({})
  const formRefs = useRef<Record<string, HTMLInputElement | null>>({})

  // Pour identification
  const [selectedOption, setSelectedOption] = useState<string | null>(null)

  function insertChar(char: string) {
    if (mode === 'complet') return
    const el = inputRef.current
    if (!el) return
    const start = el.selectionStart ?? userAnswer.length
    const end = el.selectionEnd ?? userAnswer.length
    const newVal = userAnswer.slice(0, start) + char + userAnswer.slice(end)
    setUserAnswer(newVal)
    setTimeout(() => { el.focus(); el.setSelectionRange(start + 1, start + 1) }, 0)
  }

  function insertCharInForm(char: string, person: string) {
    const el = formRefs.current[person]
    if (!el) return
    const start = el.selectionStart ?? (userForms[person] || '').length
    const end = el.selectionEnd ?? (userForms[person] || '').length
    const cur = userForms[person] || ''
    const newVal = cur.slice(0, start) + char + cur.slice(end)
    setUserForms(prev => ({ ...prev, [person]: newVal }))
    setTimeout(() => { el.focus(); el.setSelectionRange(start + 1, start + 1) }, 0)
  }

 async function generateExercise() {
  setLoading(true)
  setResult(null)
  setUserAnswer('')
  setUserForms({})
  setSelectedOption(null)
  setShowHint(false)
  setFeedback(null)

  // Charger le niveau depuis Supabase au premier exercice
  if (stats.total === 0) {
    const progress = await getProgress('conjugaison')
    if (progress) {
      setLevel(progress.level)
      setStats({ correct: progress.correct, total: progress.total })
    }
  }

  const typeMap: Record<Mode, string> = {
    lacune: 'conjugaison',
    complet: 'conjugaison_complete',
    identification: 'identification',
    traduction: 'traduction',
  }

  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: typeMap[mode], level, errorHistory })
  })
  const data = await res.json()
  console.log('Exercise reçu:', data)
  setExercise(data)
  setLoading(false)
}

  function normalize(s: string) {
    return s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  }

async function checkAnswer() {
  if (!exercise) return
  let isCorrect = false
  let correctAnswer = ''
  let feedbackText = ''

  if (mode === 'identification') {
    isCorrect = selectedOption === exercise.answer_tense
    correctAnswer = exercise.answer_tense
    feedbackText = exercise.explanation
  } else if (mode === 'complet') {
    isCorrect = PERSONS.every(p =>
      normalize(userForms[p] || '') === normalize(exercise.answers[p] || '')
    )
    correctAnswer = Object.entries(exercise.answers).map(([p, f]) => `${p}: ${f}`).join(', ')
    feedbackText = exercise.explanation
  } else {
    // Pour lacune et traduction → correction IA
    const res = await fetch('/api/correct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userAnswer: mode === 'lacune' ? userAnswer : userAnswer,
        correctAnswer: exercise.answer,
        verb: exercise.verb,
        tense: exercise.tense,
        type: mode
      })
    })
    const correction = await res.json()
    isCorrect = correction.correct
    feedbackText = correction.feedback
    setFeedback({ correct_answer: correction.correct_answer, explanation: correction.feedback })
  }

  const newLevel = isCorrect ? Math.min(level + 1, 10) : Math.max(level - 1, 1)
  setResult(isCorrect ? 'correct' : 'incorrect')
  setLevel(newLevel)
  setStats(prev => ({ correct: prev.correct + (isCorrect ? 1 : 0), total: prev.total + 1 }))

  if (!isCorrect) {
    setErrorHistory(prev => [...prev.slice(-4), exercise.tense || exercise.answer_tense])
  }

  await updateProgress('conjugaison', isCorrect, newLevel)
  await saveExercise({
    module: 'conjugaison',
    level,
    correct: isCorrect,
    tense: exercise.tense || exercise.answer_tense,
    error_type: !isCorrect ? (exercise.tense || exercise.answer_tense) : undefined
  })

  if (exercise.vocabulary?.length > 0) {
    await saveVocabulary(exercise.vocabulary.map((v: any) => ({ ...v, source: 'conjugaison' })))
  }
}

  const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : null
  const currentMode = MODES.find(m => m.key === mode)!

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>🔤 Conjugaison</h1>
          <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>Exercices adaptatifs · Niveau {level}/10</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f97316' }}>{accuracy !== null ? `${accuracy}%` : '—'}</div>
          <div style={{ fontSize: '12px', color: '#9ca3af' }}>{stats.total} exercices</div>
        </div>
      </div>

      {/* Level bar */}
      <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '16px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af', marginBottom: '8px' }}>
          <span>Niveau actuel</span><span>{level}/10</span>
        </div>
        <div style={{ background: '#f3f4f6', borderRadius: '999px', height: '6px' }}>
          <div style={{ background: '#f97316', borderRadius: '999px', height: '6px', width: `${level * 10}%`, transition: 'width 0.5s' }} />
        </div>
      </div>

      {/* Mode selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '16px' }}>
        {MODES.map(m => (
          <button
            key={m.key}
            onClick={() => { setMode(m.key as Mode); setExercise(null); setResult(null) }}
            style={{
              padding: '12px', borderRadius: '12px', border: '2px solid',
              borderColor: mode === m.key ? '#f97316' : '#e5e7eb',
              background: mode === m.key ? '#fff7ed' : 'white',
              cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s'
            }}
          >
            <div style={{ fontSize: '14px', fontWeight: '600', color: mode === m.key ? '#f97316' : '#374151' }}>{m.label}</div>
            <div style={{ fontSize: '12px', color: '#9ca3af', marginTop: '2px' }}>{m.desc}</div>
          </button>
        ))}
      </div>

      {/* Tableau des terminaisons */}
      <div style={{ marginBottom: '16px' }}>
        <button
          onClick={() => setShowTable(!showTable)}
          style={{ fontSize: '13px', color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0' }}
        >
          {showTable ? '▼' : '▶'} Tableau des terminaisons {showTable ? '(masquer)' : '(afficher)'}
        </button>
        {showTable && (
          <div style={{ marginTop: '8px', background: 'white', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#fff7ed' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: '#f97316', fontWeight: '600', borderBottom: '1px solid #e5e7eb' }}>Temps</th>
                  {PERSONS.map(p => (
                    <th key={p} style={{ padding: '10px 8px', textAlign: 'center', color: '#6b7280', fontWeight: '500', borderBottom: '1px solid #e5e7eb', fontSize: '11px' }}>{p}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TENSES_TABLE.map((row, i) => (
                  <tr key={row.tense} style={{ background: i % 2 === 0 ? 'white' : '#fafafa' }}>
                    <td style={{ padding: '8px 12px', fontWeight: '500', color: '#374151', borderBottom: '1px solid #f3f4f6' }}>{row.tense}</td>
                    {row.forms.map((f, j) => (
                      <td key={j} style={{ padding: '8px', textAlign: 'center', color: '#f97316', fontWeight: '500', borderBottom: '1px solid #f3f4f6', fontFamily: 'monospace' }}>{f}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Exercise area */}
      {!exercise && !loading && (
        <div style={{ background: 'white', borderRadius: '16px', border: '2px dashed #e5e7eb', padding: '48px', textAlign: 'center' }}>
          <p style={{ color: '#9ca3af', marginBottom: '16px' }}>Mode : {currentMode.label}</p>
          <button onClick={generateExercise} style={{ background: '#f97316', color: 'white', border: 'none', borderRadius: '12px', padding: '12px 32px', fontWeight: '600', fontSize: '15px', cursor: 'pointer' }}>
            Générer un exercice
          </button>
        </div>
      )}

      {loading && (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '48px', textAlign: 'center' }}>
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>🤔</div>
          <p style={{ color: '#9ca3af' }}>L'IA prépare ton exercice...</p>
        </div>
      )}

      {exercise && !loading && (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '24px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>

          {/* LACUNE */}
          {mode === 'lacune' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ background: '#fff7ed', color: '#f97316', fontSize: '12px', fontWeight: '600', padding: '4px 12px', borderRadius: '999px' }}>{exercise.tense}</span>
                <span style={{ background: '#f3f4f6', color: '#6b7280', fontSize: '12px', fontWeight: '500', padding: '4px 12px', borderRadius: '999px' }}>{exercise.verb}</span>
              </div>
              <p style={{ fontSize: '20px', fontWeight: '500', color: '#1f2937', lineHeight: '1.6', margin: 0 }}>{exercise.sentence}</p>
              <SpanishKeys onInsert={insertChar} />
              <input
                ref={inputRef}
                type="text"
                value={userAnswer}
                onChange={e => setUserAnswer(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !result && checkAnswer()}
                placeholder="Ta réponse..."
                disabled={!!result}
                style={{ border: '2px solid #e5e7eb', borderRadius: '12px', padding: '12px 16px', fontSize: '16px', outline: 'none', color: '#1f2937', background: result ? '#f9fafb' : 'white' }}
              />
              {!result && <button onClick={() => setShowHint(true)} style={{ fontSize: '12px', color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>💡 Voir un indice</button>}
              {showHint && <p style={{ fontSize: '13px', color: '#f97316', background: '#fff7ed', padding: '10px 14px', borderRadius: '10px', margin: 0 }}>{exercise.hint}</p>}
            </div>
          )}

          {/* TRADUCTION */}
          {mode === 'traduction' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ background: '#eff6ff', color: '#3b82f6', fontSize: '12px', fontWeight: '600', padding: '4px 12px', borderRadius: '999px' }}>🇫🇷 → 🇪🇸</span>
                <span style={{ background: '#f3f4f6', color: '#6b7280', fontSize: '12px', padding: '4px 12px', borderRadius: '999px' }}>{exercise.tense}</span>
              </div>
              <div style={{ background: '#eff6ff', borderRadius: '12px', padding: '16px' }}>
                <p style={{ fontSize: '18px', fontWeight: '500', color: '#1e40af', margin: 0 }}>{exercise.french}</p>
              </div>
              <SpanishKeys onInsert={insertChar} />
              <input
                ref={inputRef}
                type="text"
                value={userAnswer}
                onChange={e => setUserAnswer(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !result && checkAnswer()}
                placeholder="Ta traduction en espagnol..."
                disabled={!!result}
                style={{ border: '2px solid #e5e7eb', borderRadius: '12px', padding: '12px 16px', fontSize: '16px', outline: 'none', color: '#1f2937', background: result ? '#f9fafb' : 'white' }}
              />
              {!result && <button onClick={() => setShowHint(true)} style={{ fontSize: '12px', color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>💡 Voir un indice</button>}
              {showHint && <p style={{ fontSize: '13px', color: '#3b82f6', background: '#eff6ff', padding: '10px 14px', borderRadius: '10px', margin: 0 }}>{exercise.hint}</p>}
            </div>
          )}

          {/* IDENTIFICATION */}
          {mode === 'identification' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>Quel temps est utilisé ?</p>
              <div style={{ background: '#f9fafb', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
                <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 8px 0', fontFamily: 'monospace' }}>{exercise.conjugated}</p>
                <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>({exercise.verb})</p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                {exercise.options?.map((opt: string) => (
                  <button
                    key={opt}
                    onClick={() => !result && setSelectedOption(opt)}
                    disabled={!!result}
                    style={{
                      padding: '12px', borderRadius: '10px', border: '2px solid',
                      borderColor: result
                        ? opt === exercise.answer_tense ? '#22c55e'
                          : opt === selectedOption ? '#ef4444' : '#e5e7eb'
                        : selectedOption === opt ? '#f97316' : '#e5e7eb',
                      background: result
                        ? opt === exercise.answer_tense ? '#f0fdf4'
                          : opt === selectedOption ? '#fef2f2' : 'white'
                        : selectedOption === opt ? '#fff7ed' : 'white',
                      color: '#374151', cursor: result ? 'default' : 'pointer',
                      fontSize: '14px', fontWeight: '500', transition: 'all 0.15s'
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {!result && <button onClick={() => setShowHint(true)} style={{ fontSize: '12px', color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>💡 Voir un indice</button>}
              {showHint && <p style={{ fontSize: '13px', color: '#f97316', background: '#fff7ed', padding: '10px 14px', borderRadius: '10px', margin: 0 }}>{exercise.hint}</p>}
            </div>
          )}

          {/* CONJUGAISON COMPLÈTE */}
          {mode === 'complet' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ background: '#f0fdf4', color: '#16a34a', fontSize: '12px', fontWeight: '600', padding: '4px 12px', borderRadius: '999px' }}>{exercise.tense}</span>
                <span style={{ background: '#f3f4f6', color: '#6b7280', fontSize: '12px', padding: '4px 12px', borderRadius: '999px' }}>{exercise.verb} — {exercise.translation}</span>
              </div>
              <p style={{ fontSize: '15px', color: '#6b7280', margin: 0 }}>Conjugue le verbe à toutes les personnes :</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {PERSONS.map(person => {
                  const correct = exercise.answers[person]
                  const userVal = userForms[person] || ''
                  const isCorrect = result && normalize(userVal) === normalize(correct)
                  const isWrong = result && normalize(userVal) !== normalize(correct)
                  return (
                    <div key={person} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ width: '80px', fontSize: '14px', color: '#6b7280', fontWeight: '500', flexShrink: 0 }}>{person}</span>
                      <input
                        ref={el => { formRefs.current[person] = el }}
                        type="text"
                        value={userVal}
                        onChange={e => setUserForms(prev => ({ ...prev, [person]: e.target.value }))}
                        disabled={!!result}
                        placeholder="..."
                        style={{
                          flex: 1, border: '2px solid', padding: '8px 12px', borderRadius: '10px', fontSize: '15px', outline: 'none',
                          borderColor: isCorrect ? '#22c55e' : isWrong ? '#ef4444' : '#e5e7eb',
                          background: isCorrect ? '#f0fdf4' : isWrong ? '#fef2f2' : 'white',
                          color: '#1f2937'
                        }}
                      />
                      {isWrong && <span style={{ fontSize: '13px', color: '#ef4444', minWidth: '80px' }}>→ {correct}</span>}
                      {isCorrect && <span style={{ fontSize: '16px' }}>✅</span>}
                    </div>
                  )
                })}
              </div>

              <div style={{ marginTop: '4px' }}>
                <p style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '6px' }}>Lettres spéciales :</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {['á','é','í','ó','ú','ü','ñ','¿','¡'].map(c => (
                    <button
                      key={c}
                      onClick={() => {
                        const focused = Object.keys(formRefs.current).find(p => formRefs.current[p] === document.activeElement)
                        if (focused) insertCharInForm(c, focused)
                      }}
                      style={{ background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '4px 8px', fontSize: '14px', cursor: 'pointer', color: '#374151' }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div style={{ marginTop: '16px', borderRadius: '12px', padding: '16px', background: result === 'correct' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${result === 'correct' ? '#bbf7d0' : '#fecaca'}` }}>
              <p style={{ fontWeight: '600', color: result === 'correct' ? '#16a34a' : '#dc2626', margin: '0 0 8px 0' }}>
                {result === 'correct' ? '✅ Correct !' : '❌ Pas tout à fait...'}
              </p>
              <p style={{ fontSize: '14px', color: '#374151', margin: '0 0 6px 0' }}>
                <strong>Réponse correcte :</strong> {feedback?.correct_answer ?? exercise.answer}
              </p>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
                {feedback?.explanation ?? exercise.explanation}
              </p>
            </div>
          )}

          {/* Buttons */}
          <div style={{ marginTop: '16px' }}>
            {!result ? (
              <button
                onClick={checkAnswer}
                disabled={mode === 'identification' ? !selectedOption : mode === 'complet' ? Object.keys(userForms).length === 0 : !userAnswer.trim()}
                style={{ width: '100%', background: '#f97316', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontWeight: '600', fontSize: '15px', cursor: 'pointer' }}
              >
                Vérifier
              </button>
            ) : (
              <button
                onClick={generateExercise}
                style={{ width: '100%', background: '#f97316', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontWeight: '600', fontSize: '15px', cursor: 'pointer' }}
              >
                Exercice suivant →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}