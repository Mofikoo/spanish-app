'use client'

import { useState, useRef } from 'react'
import SpanishKeys from '@/components/SpanishKeys'
import { getProgress, updateProgress, saveExercise, saveVocabulary } from '@/lib/db'

type Exercise = {
  sentence: string
  answer: string
  hint: string
  explanation: string
  translation: string
  vocabulary?: { spanish: string; french: string }[]
}

type Result = 'correct' | 'incorrect' | null

export default function Lacunes() {
  const [exercise, setExercise] = useState<Exercise | null>(null)
  const [userAnswer, setUserAnswer] = useState('')
  const [result, setResult] = useState<Result>(null)
  const [loading, setLoading] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [level, setLevel] = useState(3)
  const [stats, setStats] = useState({ correct: 0, total: 0 })
  const inputRef = useRef<HTMLInputElement>(null)

  function insertChar(char: string) {
    const input = inputRef.current
    if (!input) return
    const start = input.selectionStart ?? userAnswer.length
    const end = input.selectionEnd ?? userAnswer.length
    const newVal = userAnswer.slice(0, start) + char + userAnswer.slice(end)
    setUserAnswer(newVal)
    setTimeout(() => {
      input.focus()
      input.setSelectionRange(start + 1, start + 1)
    }, 0)
  }

  async function generateExercise() {
  setLoading(true)
  setResult(null)
  setUserAnswer('')
  setShowHint(false)

  if (stats.total === 0) {
    const progress = await getProgress('lacunes')
    if (progress) {
      setLevel(progress.level)
      setStats({ correct: progress.correct, total: progress.total })
    }
  }

  const res = await fetch('/api/lacunes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ level })
  })
  const data = await res.json()
  setExercise(data)
  setLoading(false)
}

  async function checkAnswer() {
  if (!exercise || !userAnswer.trim()) return

  const normalize = (s: string) => s.trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')

  const isCorrect = normalize(userAnswer) === normalize(exercise.answer)
  const newLevel = isCorrect ? Math.min(level + 1, 10) : Math.max(level - 1, 1)

  setResult(isCorrect ? 'correct' : 'incorrect')
  setLevel(newLevel)
  setStats(prev => ({
    correct: prev.correct + (isCorrect ? 1 : 0),
    total: prev.total + 1
  }))

  await updateProgress('lacunes', isCorrect, newLevel)
  await saveExercise({
    module: 'lacunes',
    level,
    correct: isCorrect,
    error_type: !isCorrect ? exercise.answer : undefined
  })

  if (exercise.vocabulary && exercise.vocabulary.length > 0) {
    await saveVocabulary(exercise.vocabulary.map((v: any) => ({ ...v, source: 'lacunes' })))
  }
}

  const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : null
  const parts = exercise?.sentence.split('___') ?? []

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">✏️ Phrases à trous</h1>
          <p className="text-gray-500 text-sm mt-1">Complète la phrase · Niveau {level}/10</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-blue-500">{accuracy !== null ? `${accuracy}%` : '—'}</div>
          <div className="text-xs text-gray-500">{stats.total} exercices</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Niveau actuel</span><span>{level}/10</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2">
          <div className="bg-blue-500 h-2 rounded-full transition-all duration-500" style={{ width: `${level * 10}%` }} />
        </div>
      </div>

      {!exercise && !loading && (
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
          <p className="text-gray-400 mb-4">Prêt à commencer ?</p>
          <button onClick={generateExercise} className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-8 py-3 rounded-xl transition-colors">
            Générer un exercice
          </button>
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <div className="text-4xl mb-3 animate-bounce">🤔</div>
          <p className="text-gray-500">L'IA prépare ta phrase...</p>
        </div>
      )}

      {exercise && !loading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
          <p className="text-sm text-gray-400 italic">"{exercise.translation}"</p>

          <div className="text-xl text-gray-800 font-medium leading-relaxed flex flex-wrap items-center gap-2">
            <span>{parts[0]}</span>
            <input
              ref={inputRef}
              type="text"
              value={userAnswer}
              onChange={e => setUserAnswer(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !result && checkAnswer()}
              disabled={!!result}
              placeholder="___"
              className={`border-b-2 bg-transparent text-center font-bold focus:outline-none transition-colors px-2 min-w-24 ${
                result === 'correct' ? 'border-green-500 text-green-600' :
                result === 'incorrect' ? 'border-red-500 text-red-600' :
                'border-blue-400 text-blue-700'
              }`}
            />
            <span>{parts[1]}</span>
          </div>

          <SpanishKeys onInsert={insertChar} />

          {!result && (
            <button onClick={() => setShowHint(true)} className="text-xs text-gray-400 hover:text-blue-500 transition-colors">
              💡 Voir un indice
            </button>
          )}
          {showHint && (
            <p className="text-sm text-blue-600 bg-blue-50 px-4 py-2 rounded-lg">{exercise.hint}</p>
          )}

          {result && (
            <div style={{ marginTop: '16px', borderRadius: '12px', padding: '16px', background: result === 'correct' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${result === 'correct' ? '#bbf7d0' : '#fecaca'}` }}>
              <p style={{ fontWeight: '600', color: result === 'correct' ? '#16a34a' : '#dc2626', margin: '0 0 8px 0' }}>
                {result === 'correct' ? '✅ Correct !' : '❌ Pas tout à fait...'}
              </p>
              <p style={{ fontSize: '14px', color: '#374151', margin: '0 0 6px 0' }}>
                <strong>Réponse correcte :</strong> {exercise.answer}
              </p>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>{exercise.explanation}</p>
            </div>
          )}

          <div className="flex gap-3">
            {!result ? (
              <button onClick={checkAnswer} disabled={!userAnswer.trim()} className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold py-3 rounded-xl transition-colors">
                Vérifier
              </button>
            ) : (
              <button onClick={generateExercise} className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-xl transition-colors">
                Phrase suivante →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}