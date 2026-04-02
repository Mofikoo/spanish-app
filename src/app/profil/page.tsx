'use client'

import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getGlobalStats, getWeeklyProgress } from '@/lib/db'

type Stats = {
  total: number
  accuracy: number | null
  activeDays: number
  streak: number
  progress: { module: string; level: number; total: number; correct: number }[]
}

const MODULE_COLORS: Record<string, string> = {
  conjugaison: '#f97316',
  lacunes: '#3b82f6',
  dialogue: '#22c55e',
}

const MODULE_LABELS: Record<string, string> = {
  conjugaison: '🔤 Conjugaison',
  lacunes: '✏️ Lacunes',
  dialogue: '💬 Dialogue',
}

export default function Profil() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [weeklyData, setWeeklyData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeLines, setActiveLines] = useState({ conjugaison: true, lacunes: true, dialogue: true })

  useEffect(() => {
    async function load() {
      const [s, w] = await Promise.all([getGlobalStats(), getWeeklyProgress()])
      setStats(s)
      setWeeklyData(w)
      setLoading(false)
    }
    load()
  }, [])

  function toggleLine(key: string) {
    setActiveLines(prev => ({ ...prev, [key]: !prev[key as keyof typeof prev] }))
  }

  if (loading) {
    return (
      <div style={{ maxWidth: '720px', margin: '0 auto', textAlign: 'center', paddingTop: '80px' }}>
        <div style={{ fontSize: '36px', marginBottom: '12px' }}>👤</div>
        <p style={{ color: '#9ca3af' }}>Chargement de ton profil...</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>👤 Profil</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>Ta progression et tes statistiques</p>
      </div>

      {/* Avatar */}
      <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '24px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '20px' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#f97316', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>
          🧑‍🎓
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: '700', fontSize: '18px', color: '#1f2937', margin: '0 0 4px 0' }}>Apprenant</p>
          <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>
            Niveau estimé : <strong style={{ color: '#f97316' }}>B1</strong> · Espagnol
          </p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f97316' }}>🔥 {stats?.streak ?? 0}</div>
          <div style={{ fontSize: '12px', color: '#9ca3af' }}>jours de suite</div>
        </div>
      </div>

      {/* Stats globales */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
        {[
          { emoji: '⚡', value: String(stats?.total ?? 0), label: 'Exercices total' },
          { emoji: '🎯', value: stats?.accuracy != null ? `${stats.accuracy}%` : '—', label: 'Précision globale' },
          { emoji: '📅', value: String(stats?.activeDays ?? 0), label: 'Jours actifs' },
        ].map(stat => (
          <div key={stat.label} style={{ background: 'white', borderRadius: '14px', border: '1px solid #e5e7eb', padding: '20px', textAlign: 'center' }}>
            <div style={{ fontSize: '24px', marginBottom: '6px' }}>{stat.emoji}</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937' }}>{stat.value}</div>
            <div style={{ fontSize: '12px', color: '#9ca3af', marginTop: '4px' }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Niveau par module */}
      <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', margin: '0 0 20px 0' }}>Niveau par module</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {stats?.progress.map(p => {
            const accuracy = p.total > 0 ? Math.round((p.correct / p.total) * 100) : null
            return (
              <div key={p.module}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '14px', color: '#374151' }}>{MODULE_LABELS[p.module] ?? p.module}</span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: MODULE_COLORS[p.module] ?? '#f97316' }}>
                    {p.level}/10
                  </span>
                </div>
                <div style={{ background: '#f3f4f6', borderRadius: '999px', height: '8px' }}>
                  <div style={{ background: MODULE_COLORS[p.module] ?? '#f97316', borderRadius: '999px', height: '8px', width: `${p.level * 10}%`, transition: 'width 0.5s' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#9ca3af' }}>{p.total} exercices</span>
                  <span style={{ fontSize: '11px', color: '#9ca3af' }}>
                    {accuracy !== null ? `${accuracy}% précision` : '—'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Graphique */}
      <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', margin: 0 }}>Progression cette semaine</h2>
          <div style={{ display: 'flex', gap: '6px' }}>
            {Object.entries(MODULE_COLORS).map(([key, color]) => (
              <button
                key={key}
                onClick={() => toggleLine(key)}
                style={{
                  fontSize: '12px', padding: '4px 10px', borderRadius: '999px',
                  border: `1px solid ${color}`,
                  background: activeLines[key as keyof typeof activeLines] ? color : 'white',
                  color: activeLines[key as keyof typeof activeLines] ? 'white' : color,
                  cursor: 'pointer', transition: 'all 0.15s'
                }}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {weeklyData.every(d => d.conjugaison === null && d.lacunes === null && d.dialogue === null) ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca3af' }}>
            <p style={{ fontSize: '32px', marginBottom: '8px' }}>📊</p>
            <p style={{ fontSize: '14px' }}>Fais des exercices pour voir ta progression ici !</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
              <Tooltip
                contentStyle={{ borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: '13px' }}
                formatter={(val) => val !== null ? [`${val}%`] : ['—']}
              />
              {Object.entries(MODULE_COLORS).map(([key, color]) =>
                activeLines[key as keyof typeof activeLines] && (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={color}
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                    connectNulls={false}
                  />
                )
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}