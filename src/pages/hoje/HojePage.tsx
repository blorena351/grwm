import { useState } from 'react'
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
      <header className="flex flex-col gap-2 border-b border-line-2 pb-5">
        <h1 className="titulo-pagina">Hoje</h1>
        <p className="micro">{dataLonga(hoje)}</p>
      </header>

      <CheckinDiario
        key={tentativa}
        hoje={hoje}
        onTentarLocalizacao={() => setTentativa((t) => t + 1)}
      />
    </div>
  )
}
