interface Props {
  /** Nome do ícone Material Symbols (ex. `wb_sunny`). */
  nome: string
  /** Variante preenchida — estado ativo/selecionado. */
  cheio?: boolean
  /** O tamanho vem daqui (`text-[20px]`), como em qualquer texto. */
  className?: string
}

/** Ícone Material Symbols Outlined. Decorativo por omissão: o significado
    vive sempre no texto ou no `aria-label` de quem o usa. */
export function Simbolo({ nome, cheio = false, className = '' }: Props) {
  return (
    <span
      aria-hidden="true"
      className={`${cheio ? 'simbolo-cheio' : 'simbolo'} ${className}`}
    >
      {nome}
    </span>
  )
}
