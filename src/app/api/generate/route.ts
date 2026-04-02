import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { type, level, errorHistory } = await req.json()

  const systemPrompt = `Tu es un professeur d'espagnol expert. Tu génères des exercices adaptés au niveau de l'élève.
Tu réponds UNIQUEMENT en JSON valide, sans markdown, sans explication, sans balises, sans texte avant ou après.`

  let prompt = ''

  if (type === 'conjugaison') {
    prompt = `Génère UN SEUL exercice de conjugaison à trou en espagnol.
Niveau : ${level}/10
Erreurs fréquentes : ${errorHistory?.join(', ') || 'aucune'}

Réponds UNIQUEMENT avec ce JSON, rien d'autre :
{
  "sentence": "Phrase complète avec ___ à la place du verbe. Ex: Yo ___ al mercado cada día.",
  "verb": "ir",
  "tense": "présent de l'indicatif",
  "answer": "voy",
  "hint": "verbe irrégulier, 1ère personne du singulier",
  "explanation": "Au présent, ir → yo voy",
  "vocabulary": [{"spanish": "ir", "french": "aller"}]
}`
  }

  if (type === 'conjugaison_complete') {
    prompt = `Génère un exercice de conjugaison complète en espagnol.
Niveau : ${level}/10
Choisis un verbe adapté au niveau (régulier si niveau < 5, irrégulier sinon).

Réponds UNIQUEMENT avec ce JSON :
{
  "verb": "hablar",
  "tense": "présent de l'indicatif",
  "translation": "parler",
  "answers": {
    "yo": "hablo",
    "tú": "hablas",
    "él/ella": "habla",
    "nosotros": "hablamos",
    "vosotros": "habláis",
    "ellos/ellas": "hablan"
  },
  "explanation": "Verbe régulier en -ar : supprime -ar et ajoute les terminaisons",
  "vocabulary": [{"spanish": "hablar", "french": "parler"}]
}`
  }

  if (type === 'identification') {
    prompt = `Génère un exercice d'identification de temps en espagnol.
Niveau : ${level}/10

Réponds UNIQUEMENT avec ce JSON :
{
  "conjugated": "habían comido",
  "verb": "comer",
  "answer_tense": "plus-que-parfait",
  "answer_person": "ellos/ellas",
  "meaning": "ils avaient mangé",
  "hint": "auxiliaire haber à l'imparfait + participe passé",
  "explanation": "Le plus-que-parfait se forme avec haber à l'imparfait + participe passé",
  "options": ["présent", "plus-que-parfait", "futur simple", "imparfait"],
  "vocabulary": [{"spanish": "comer", "french": "manger"}]
}`
  }

  if (type === 'traduction') {
    prompt = `Génère un exercice de traduction français → espagnol centré sur la conjugaison.
Niveau : ${level}/10
Erreurs fréquentes : ${errorHistory?.join(', ') || 'aucune'}

Réponds UNIQUEMENT avec ce JSON :
{
  "french": "Nous mangeons du pain tous les matins.",
  "answer": "Nosotros comemos pan todas las mañanas.",
  "verb": "comer",
  "tense": "présent de l'indicatif",
  "hint": "verbe régulier en -er, 1ère personne du pluriel",
  "explanation": "comer → nosotros comemos. Verbe régulier en -er.",
  "vocabulary": [{"spanish": "pan", "french": "pain"}, {"spanish": "mañana", "french": "matin"}]
}`
  }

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