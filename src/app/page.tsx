'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getGlobalStats } from '@/lib/db'

const modules = [
  {
    href: '/conjugaison',
    emoji: '🔤',
    title: 'Conjugaison',
    description: 'Entraîne-toi sur les temps et les verbes irréguliers',
    color: 'border-orange-200 hover:border-orange-400',
    bg: '#fff7ed',
    accent: '#f97316',
  },
  {
    href: '/lacunes',
    emoji: '✏️',
    title: 'Phrases à trous',
    description: 'Complète des phrases générées selon ton niveau',
    color: 'border-blue-200 hover:border-blue-400',
    bg: '#eff6ff',
    accent: '#3b82f6',
  },
  {
    href: '/dialogue',
    emoji: '💬',
    title: 'Dialogue IA',
    description: 'Conversation libre en espagnol avec correction',
    color: 'border-green-200 hover:border-green-400',
    bg: '#f0fdf4',
    accent: '#22c55e',
  },
  {
    href: '/vocabulaire',
    emoji: '📚',
    title: 'Vocabulaire',
    description: 'Révise les mots vus pendant tes exercices',
    color: 'border-purple-200 hover:border-purple-400',
    bg: '#faf5ff',
    accent: '#a855f7',
  },
]

type Stats = {
  total: number
  accuracy: number | null
  activeDays: number
  streak: number
  progress: { module: string; level: number; total: number; correct: number }[]
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const data = await getGlobalStats()
      setStats(data)
      setLoading(false)
    }
    load()
  }, [])

  const statCards = [
    { emoji: '⚡', value: loading ? '…' : String(stats?.total ?? 0), label: 'Exercices total' },
    { emoji: '🔥', value: loading ? '…' : `${stats?.streak ?? 0}j`, label: 'Série en cours' },
    { emoji: '🎯', value: loading ? '…' : stats?.accuracy != null ? `${stats.accuracy}%` : '—', label: 'Précision' },
    { emoji: '📈', value: loading ? '…' : 'B1', label: 'Niveau estimé' },
  ]

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>¡Hola! 👋</h1>
        <p style={{ color: '#6b7280', marginTop: '4px' }}>Prêt à pratiquer ton espagnol aujourd'hui ?</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '32px' }}>
        {statCards.map(stat => (
          <div key={stat.label} style={{ background: 'white', borderRadius: '14px', border: '1px solid #e5e7eb', padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '22px', marginBottom: '6px' }}>{stat.emoji}</div>
            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#1f2937' }}>{stat.value}</div>
            <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Progression par module */}
      {stats && stats.progress.length > 0 && (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '20px', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '600', color: '#1f2937', margin: '0 0 16px 0' }}>Niveau par module</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {stats.progress.map(p => {
              const mod = modules.find(m => m.href.includes(p.module))
              const accuracy = p.total > 0 ? Math.round((p.correct / p.total) * 100) : null
              return (
                <div key={p.module}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '13px', color: '#374151' }}>{mod?.emoji} {p.module}</span>
                    <span style={{ fontSize: '13px', color: mod?.accent ?? '#f97316', fontWeight: '600' }}>
                      {p.level}/10 {accuracy !== null ? `· ${accuracy}%` : ''}
                    </span>
                  </div>
                  <div style={{ background: '#f3f4f6', borderRadius: '999px', height: '6px' }}>
                    <div style={{ background: mod?.accent ?? '#f97316', borderRadius: '999px', height: '6px', width: `${p.level * 10}%`, transition: 'width 0.5s' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modules */}
      <h2 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', margin: '0 0 12px 0' }}>Modules d'entraînement</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {modules.map(mod => (
          <Link
            key={mod.href}
            href={mod.href}
            style={{
              display: 'block', borderRadius: '16px', padding: '20px',
              background: mod.bg, border: `2px solid`,
              borderColor: '#e5e7eb', textDecoration: 'none',
              transition: 'all 0.2s'
            }}
          >
            <div style={{ fontSize: '32px', marginBottom: '10px' }}>{mod.emoji}</div>
            <h3 style={{ fontSize: '15px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 4px 0' }}>{mod.title}</h3>
            <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>{mod.description}</p>
          </Link>
        ))}
      </div>

      {/* Conseil */}
      <div style={{ background: '#f97316', borderRadius: '16px', padding: '20px' }}>
        <p style={{ fontSize: '12px', fontWeight: '500', color: 'rgba(255,255,255,0.8)', margin: '0 0 6px 0' }}>💡 Conseil du jour</p>
        <p style={{ fontWeight: '600', color: 'white', margin: 0, fontSize: '14px' }}>
          {stats?.total === 0
            ? 'Commence par 10 minutes de conjugaison — c\'est la base de tout !'
            : stats?.accuracy != null && stats.accuracy < 60
            ? 'Ta précision est faible, prends le temps de lire les explications après chaque erreur.'
            : stats?.streak === 0
            ? 'Reviens chaque jour pour maintenir ta progression — la régularité est clé !'
            : '¡Muy bien! Continue comme ça, tu progresses bien !'}
        </p>
      </div>
    </div>
  )
}