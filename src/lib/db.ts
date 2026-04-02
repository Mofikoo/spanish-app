import { supabase } from './supabase'

// --- PROGRESS ---

export async function getProgress(module: string) {
  const { data } = await supabase
    .from('progress')
    .select('*')
    .eq('module', module)
    .single()
  return data
}

export async function updateProgress(module: string, correct: boolean, level: number) {
  const current = await getProgress(module)
  if (!current) return

  await supabase
    .from('progress')
    .update({
      level: Math.min(Math.max(level, 1), 10),
      total: current.total + 1,
      correct: current.correct + (correct ? 1 : 0),
      updated_at: new Date().toISOString()
    })
    .eq('module', module)
}

// --- EXERCISES ---

export async function saveExercise(data: {
  module: string
  level: number
  correct: boolean
  tense?: string
  error_type?: string
}) {
  await supabase.from('exercises').insert(data)
}

// --- VOCABULARY ---

export async function saveVocabulary(words: { spanish: string; french: string; source: string }[]) {
  for (const word of words) {
    const { data } = await supabase
      .from('vocabulary')
      .select('id, seen')
      .eq('spanish', word.spanish)
      .single()

    if (data) {
      await supabase
        .from('vocabulary')
        .update({ seen: data.seen + 1 })
        .eq('spanish', word.spanish)
    } else {
      await supabase
        .from('vocabulary')
        .insert(word)
    }
  }
}

export async function getVocabulary() {
  const { data } = await supabase
    .from('vocabulary')
    .select('*')
    .order('seen', { ascending: false })
  return data ?? []
}

// --- STATS GLOBALES ---

export async function getGlobalStats() {
  const { data: exercises } = await supabase
    .from('exercises')
    .select('correct, created_at')
    .order('created_at', { ascending: false })

  const { data: progress } = await supabase
    .from('progress')
    .select('*')

  const total = exercises?.length ?? 0
  const correct = exercises?.filter(e => e.correct).length ?? 0
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : null

  // Jours actifs
  const days = new Set(exercises?.map(e => e.created_at.slice(0, 10)) ?? [])

  // Série actuelle
  let streak = 0
  const today = new Date().toISOString().slice(0, 10)
  let current = new Date()
  while (days.has(current.toISOString().slice(0, 10))) {
    streak++
    current.setDate(current.getDate() - 1)
  }

  return { total, accuracy, activeDays: days.size, streak, progress: progress ?? [] }
}

// --- PROGRESSION PAR JOUR (pour le graphique) ---

export async function getWeeklyProgress() {
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)

  const { data } = await supabase
    .from('exercises')
    .select('correct, module, created_at')
    .gte('created_at', sevenDaysAgo.toISOString())

  const days: Record<string, Record<string, { correct: number; total: number }>> = {}

  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    days[key] = {
      conjugaison: { correct: 0, total: 0 },
      lacunes: { correct: 0, total: 0 },
      dialogue: { correct: 0, total: 0 },
    }
  }

  for (const ex of data ?? []) {
    const day = ex.created_at.slice(0, 10)
    if (days[day] && days[day][ex.module]) {
      days[day][ex.module].total++
      if (ex.correct) days[day][ex.module].correct++
    }
  }

  return Object.entries(days).map(([date, modules]) => ({
    day: new Date(date).toLocaleDateString('fr-FR', { weekday: 'short' }),
    conjugaison: modules.conjugaison.total > 0 ? Math.round((modules.conjugaison.correct / modules.conjugaison.total) * 100) : null,
    lacunes: modules.lacunes.total > 0 ? Math.round((modules.lacunes.correct / modules.lacunes.total) * 100) : null,
    dialogue: modules.dialogue.total > 0 ? Math.round((modules.dialogue.correct / modules.dialogue.total) * 100) : null,
  }))
}