import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { level } = await req.json()

  const systemPrompt = `Tu es un professeur d'espagnol expert. Tu génères des exercices de phrases à trous adaptés au niveau de l'élève.
Tu réponds UNIQUEMENT en JSON valide, sans markdown, sans explication.`

 const prompt = `Génère une phrase en espagnol avec un mot manqué (___).
Niveau : ${level}/10 (1=débutant, 10=avancé)

Le mot manqué peut être : un article, une préposition, un verbe conjugué, un pronom, un adjectif.
La phrase doit être naturelle et utile dans la vie quotidienne.

Réponds UNIQUEMENT avec ce JSON :
{
  "sentence": "La phrase avec ___ à la place du mot manqué",
  "answer": "le mot manqué",
  "hint": "un indice court en français",
  "explanation": "explication courte en français de la règle grammaticale",
  "translation": "traduction française de la phrase complète",
  "vocabulary": [{"spanish": "mot1", "french": "traduction1"}, {"spanish": "mot2", "french": "traduction2"}]
}`

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.0-flash-001',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ]
    })
  })

  const data = await response.json()
  const content = data.choices[0].message.content

  try {
    const clean = content.replace(/```json|```/g, '').trim()
    const exercise = JSON.parse(clean)
    return NextResponse.json(exercise)
  } catch {
    return NextResponse.json({ error: 'Erreur de génération' }, { status: 500 })
  }
}