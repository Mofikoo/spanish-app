import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { userAnswer, correctAnswer, verb, tense, type } = await req.json()

  const prompt = `Tu es un professeur d'espagnol. Évalue si la réponse de l'élève est correcte.

Type d'exercice : ${type}
Réponse attendue : "${correctAnswer}"
Réponse de l'élève : "${userAnswer}"
Verbe : ${verb}
Temps : ${tense}

Règles d'évaluation :
- Pour une traduction : accepte si le sens est correct et la conjugaison est juste, même si les mots exacts diffèrent
- Pour une conjugaison : la forme verbale doit être exacte
- Ignore la ponctuation, les majuscules, les articles optionnels
- Ignore "nosotros" vs sans pronom (en espagnol les pronoms sont souvent omis)

Réponds UNIQUEMENT avec ce JSON :
{
  "correct": true ou false,
  "correct_answer": "la phrase correcte complète à afficher à l'élève",
  "feedback": "explication courte en français pourquoi c'est correct ou incorrect"
}`

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.0-flash-001',
      messages: [{ role: 'user', content: prompt }]
    })
  })

  const data = await response.json()
  const content = data.choices[0].message.content

  try {
    const clean = content.replace(/```json|```/g, '').trim()
    return NextResponse.json(JSON.parse(clean))
  } catch {
    return NextResponse.json({ correct: false, correct_answer: correctAnswer, feedback: 'Erreur de correction' })
  }
}