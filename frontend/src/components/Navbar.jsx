
import { Wallet } from 'lucide-react'

export default function Navbar() {
  return (
    <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8">

      <div>
        <h2 className="text-lg font-semibold text-primary">
          Assemblée générale
        </h2>

        <p className="text-xs text-slate-500">
          Plateforme de vote décentralisée
        </p>
      </div>

      <button
        disabled
        title="Connexion MetaMask à venir"
        className="flex items-center gap-2 bg-primary text-white px-5 py-3 rounded-xl"
      >
        <Wallet size={18} />
        Connecter mon portefeuille
      </button>

    </header>
  )
}
