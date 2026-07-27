import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HojePage } from './pages/hoje/HojePage'
import { PecasPage } from './pages/pecas/PecasPage'
import { OutfitsPage } from './pages/outfits/OutfitsPage'
import { ViagensPage } from './pages/viagens/ViagensPage'
import { DefinicoesPage } from './pages/definicoes/DefinicoesPage'

// Router da app. Cada feature vive na sua pasta em `pages/`.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HojePage />} />
        <Route path="pecas" element={<PecasPage />} />
        <Route path="outfits" element={<OutfitsPage />} />
        <Route path="viagens" element={<ViagensPage />} />
        {/* Sem tab própria (a nav tem 4): entra-se pelo cabeçalho da Hoje. */}
        <Route path="definicoes" element={<DefinicoesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
