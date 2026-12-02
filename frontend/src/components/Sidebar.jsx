
import { NavLink } from 'react-router-dom'

import {
  Building2,
  LayoutDashboard,
  Users,
  Vote,
  ChartPie,
  History,
  Settings,
  ShieldCheck,
} from 'lucide-react'

const navigation = [
  {
    label: 'Tableau de bord',
    path: '/',
    icon: LayoutDashboard,
  },
  {
    label: 'Copropriétaires',
    path: '/coproprietaires',
    icon: Users,
  },
  {
    label: 'Résolutions',
    path: '/resolutions',
    icon: Vote,
  },
  {
    label: 'Résultats',
    path: '/resultats',
    icon: ChartPie,
  },
  {
    label: 'Historique',
    path: '/historique',
    icon: History,
  },
  {
    label: 'Paramètres',
    path: '/parametres',
    icon: Settings,
  },
]

export default function Sidebar() {
  return (
    <aside className="w-64 shrink-0 min-h-screen bg-primary text-white flex flex-col">

      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-3 rounded-xl">
            <Building2 size={26} />
          </div>

          <div>
            <h1 className="text-xl font-bold">
              CoproVote
            </h1>

            <p className="text-xs text-slate-300">
              Blockchain Governance
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 pt-8 pb-3">
        <p className="text-xs uppercase tracking-widest text-slate-400">
          Navigation
        </p>
      </div>

      <nav className="px-3 space-y-2">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg
              text-sm transition-colors ${
                isActive
                  ? 'bg-white/15 text-white font-semibold'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto p-5">
        <div className="rounded-xl bg-white/5 border border-white/10 p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck
              size={18}
              className="text-emerald-400"
            />

            <span className="text-sm font-medium">
              Blockchain Ethereum
            </span>
          </div>

          <p className="text-xs text-slate-400 mt-2">
            Réseau cible : Sepolia
          </p>

          <div className="flex items-center gap-2 mt-3">
            <span className="w-2 h-2 bg-slate-400 rounded-full" />

            <span className="text-xs text-slate-300">
              Non connecté
            </span>
          </div>
        </div>

        <p className="text-xs text-center text-slate-400 mt-5">
          CoproVote © 2026
        </p>
      </div>
    </aside>
  )
}
