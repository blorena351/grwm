import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Simbolo } from '../../components/Simbolo'
import { hojeISO } from '../../lib/datas'
import { CheckinDiario } from './CheckinDiario'
import { dataLonga } from './datas'

export function HojePage() {
  const hoje = hojeISO()
  // `useLocation` só pede a localização ao montar. Mudar a chave remonta o
  // check-in e faz o browser voltar a pedir permissão ("Tentar de novo").
  const [tentativa, setTentativa] = useState(0)

  return (
    <div className="flex flex-col gap-7">
      <header className="flex items-start justify-between gap-3 border-b border-line-2 pb-5">
        <div className="flex flex-col gap-2">
          <h1 className="titulo-pagina">Hoje</h1>
          <p className="micro">{dataLonga(hoje)}</p>
        </div>

        {/* Definições não tem tab (a nav tem 4) — entra-se por aqui. */}
        <Link
          to="/definicoes"
          aria-label="Definições"
          className="shrink-0 border border-line-2 p-2.5 text-ink transition-colors hover:border-line hover:bg-ink hover:text-bg"
        >
          <Simbolo nome="settings" className="text-[20px]" />
        </Link>
      </header>

      <CheckinDiario
        key={tentativa}
        hoje={hoje}
        onTentarLocalizacao={() => setTentativa((t) => t + 1)}
      />
    </div>
  )
}
