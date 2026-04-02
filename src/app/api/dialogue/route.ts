import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { messages, userMessage } = await req.json()

  const systemPrompt = `Tu es un assistant de conversation en espagnol pour un étudiant français de niveau B1.
Règles strictes :
- Tu réponds TOUJOURS en espagnol, de manière naturelle et adaptée au niveau B1
- Après ta réponse en espagnol, tu ajoutes une section "---" puis tu donnes en français :
  1. Les erreurs de l'utilisateur (si il y en a) avec la correction
  2. Un mot de vocabulaire utile de ta réponse avec sa traduction
- Si l'utilisateur écrit en français, réponds-lui en espagnol et encourage-le à écrire en espagnol
- Garde un ton chaleureux et encourageant
- Phrases courtes et claires, vocabulaire B1
- À la fin de ta réponse, ajoute une section "===VOCAB===" avec un JSON : [{"spanish": "mot", "french": "traduction"}]`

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
        ...messages,
        { role: 'user', content: userMessage }
      ]
    })
  })

  const data = await response.json()
  const content = data.choices[0].message.content

  // Extraire le vocabulaire
  let reply = content
  let vocabulary = []
  const vocabIndex = content.indexOf('===VOCAB===')
if (vocabIndex !== -1) {
  try {
    const vocabStr = content.slice(vocabIndex + 11).trim()
    const jsonMatch = vocabStr.match(/\[[\s\S]*\]/)
    if (jsonMatch) vocabulary = JSON.parse(jsonMatch[0])
    reply = content.slice(0, vocabIndex).trim()
  } catch { }
}

  return NextResponse.json({ reply, vocabulary })
}