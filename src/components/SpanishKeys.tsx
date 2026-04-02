type Props = {
  onInsert: (char: string) => void
}

const chars = ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ', '¿', '¡']

export default function SpanishKeys({ onInsert }: Props) {
  return (
    <div className="flex flex-wrap gap-1">
      {chars.map(c => (
        <button
          key={c}
          type="button"
          onClick={() => onInsert(c)}
          className="bg-gray-100 hover:bg-orange-100 hover:text-orange-700 text-gray-700 font-medium px-2 py-1 rounded-lg text-sm transition-colors border border-gray-200"
        >
          {c}
        </button>
      ))}
    </div>
  )
}