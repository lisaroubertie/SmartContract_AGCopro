
import { Wallet } from 'lucide-react'

export default function Navbar({ role }) {
  const isSyndic = role === 'syndic'

  return (
    <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between">
      <div>
        <h2 className="text-lg font-semibold text-primary">
          {isSyndic ? 'Espace syndic' : 'Espace copropriétaire'}
        </h2>

        <p className="text-sm text-slate-500">
          {isSyndic
            ? 'Gestion de la copropriété et des assemblées générales'
            : 'Suivi de votre copropriété et participation aux votes'}
        </p>
      </div>

      <button
        disabled
        title="Connexion du portefeuille à venir"
        className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-medium opacity-70"
      >
        <Wallet size={18} />
        Connecter mon portefeuille
      </button>
    </header>
  )
}
