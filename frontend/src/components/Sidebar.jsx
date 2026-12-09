
import { NavLink } from 'react-router-dom'
import {
  Building2,
  LayoutDashboard,
  Users,
  Vote,
  ChartPie,
  History,
} from 'lucide-react'

const navigation = {
  syndic: [
    { label: 'Tableau de bord', path: '/syndic', icon: LayoutDashboard },
    { label: 'Copropriétaires', path: '/syndic/coproprietaires', icon: Users },
    { label: 'Assemblées générales', path: '/syndic/assemblees', icon: Vote },
    { label: 'Résultats', path: '/syndic/resultats', icon: ChartPie },
  ],

  coproprietaire: [
    { label: 'Mon espace', path: '/coproprietaire', icon: LayoutDashboard },
    { label: 'Mes votes', path: '/coproprietaire/mes-votes', icon: Vote },
    { label: 'Résultats', path: '/coproprietaire/resultats', icon: ChartPie },
    { label: 'Historique', path: '/coproprietaire/historique', icon: History },
  ],
}

export default function Sidebar({ role }) {
  const isSyndic = role === 'syndic'

  return (
    <aside className="w-60 min-h-screen shrink-0 border-r border-slate-200 bg-white flex flex-col">
      <div className="px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary p-2 text-white">
            <Building2 size={21} />
          </div>

          <h1 className="text-xl font-bold text-primary">
            CoproVote
          </h1>
        </div>
      </div>

      <div className="px-6 pb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {isSyndic ? 'Espace syndic' : 'Espace copropriétaire'}
        </p>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navigation[role]?.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-accent'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-primary'
                }`
              }
            >
              <Icon size={18} />
              {item.label}
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}
