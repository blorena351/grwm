interface Props {
  label: string
  selecionado: boolean
  onClick: () => void
}

/**
 * Chip de filtro: repouso com hairline, selecionado a tinta cheia.
 * Usado nas filas horizontais de categorias (catálogo e picker de peças).
 */
export function Chip({ label, selecionado, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selecionado}
      className={`micro shrink-0 border px-3.5 py-1.5 transition-colors ${
        selecionado
          ? 'border-ink bg-ink text-bg'
          : 'border-line-2 bg-bg text-ink-2 hover:border-line hover:text-ink'
      }`}
    >
      {label}
    </button>
  )
}
