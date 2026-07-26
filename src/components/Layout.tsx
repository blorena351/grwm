import { NavLink, Outlet } from 'react-router-dom'
import { Simbolo } from './Simbolo'

const TABS = [
  { to: '/', label: 'Hoje', simbolo: 'wb_sunny' },
  { to: '/pecas', label: 'Peças', simbolo: 'checkroom' },
  { to: '/outfits', label: 'Outfits', simbolo: 'style' },
  { to: '/viagens', label: 'Viagens', simbolo: 'travel_explore' },
]

export function Layout() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col">
      <main className="flex-1 px-5 pt-8 pb-28">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line-2 bg-bg pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex w-full max-w-md">
          {TABS.map((tab) => (
            <li key={tab.to} className="flex-1">
              <NavLink
                to={tab.to}
                end={tab.to === '/'}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-1.5 py-3 text-[10px] tracking-[0.15em] uppercase transition-colors ${
                    isActive ? 'font-bold text-ink' : 'font-medium text-ink-3'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Simbolo
                      nome={tab.simbolo}
                      cheio={isActive}
                      className="text-[24px]"
                    />
                    {tab.label}
                    {/* Barra 2px: marca a tab ativa sem depender da cor. */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-0.5 ${
                        isActive ? 'bg-ink' : 'bg-transparent'
                      }`}
                    />
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
