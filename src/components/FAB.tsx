import { Simbolo } from './Simbolo'

interface Props {
  onClick: () => void
  /** Vai para o `aria-label` — o botão só mostra o ícone. */
  label: string
  simbolo?: string
}

/** Botão de acção principal: quadrado 56px, fixo em baixo à direita, acima
    da nav. Fica alinhado à coluna de conteúdo (max-w-md), não ao ecrã. */
export function FAB({ onClick, label, simbolo = 'add' }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-md">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="pointer-events-auto absolute right-5 bottom-[calc(env(safe-area-inset-bottom)+84px)] flex h-14 w-14 items-center justify-center border border-ink bg-ink text-bg transition-colors hover:bg-bg hover:text-ink active:bg-bg active:text-ink"
      >
        <Simbolo nome={simbolo} className="text-[24px]" />
      </button>
    </div>
  )
}
