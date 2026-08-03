import { Link } from 'react-router-dom'
import { Simbolo } from '../../components/Simbolo'
import { Categorias } from './Categorias'
import { CopiaDeSeguranca } from './CopiaDeSeguranca'
import { OsTeusDados } from './OsTeusDados'
import { ProtecaoDispositivo } from './ProtecaoDispositivo'

export function DefinicoesPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 border-b border-line-2 pb-5">
        <Link
          to="/"
          className="micro flex items-center gap-1.5 self-start text-ink"
        >
          <Simbolo nome="arrow_back" className="text-[18px]" />
          Hoje
        </Link>
        <h1 className="titulo-pagina">Definições</h1>
      </header>

      <OsTeusDados />
      <Categorias />
      <CopiaDeSeguranca />
      <ProtecaoDispositivo />
    </div>
  )
}
