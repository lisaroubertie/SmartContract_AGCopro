import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  useAppKit,
  useAppKitAccount,
  useAppKitProvider,
} from '@reown/appkit/react'
import {
  Wallet,
  Building2,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'

import { detecterRole } from '../blockchain/roles'

export default function Connexion() {
  const { open } = useAppKit()
  const { address, isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')
  const navigate = useNavigate()

  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    let annule = false

    async function verifierPortefeuille() {
      if (!isConnected || !address || !walletProvider) return

      setChargement(true)
      setErreur('')

      try {
        const role = await detecterRole(walletProvider, address)

        if (annule) return

        if (role === 'syndic') {
          navigate('/syndic', { replace: true })
        } else if (role === 'coproprietaire') {
          navigate('/coproprietaire', { replace: true })
        } else {
          setErreur(
            'Cette adresse ne possède aucun rôle autorisé dans cette copropriété.'
          )
        }
      } catch (error) {
        if (annule) return

        console.error('Erreur de vérification du rôle :', error)

        setErreur(
          error.message || 'Impossible de vérifier votre portefeuille.'
        )
      } finally {
        if (!annule) setChargement(false)
      }
    }

    verifierPortefeuille()

    return () => {
      annule = true
    }
  }, [isConnected, address, walletProvider, navigate])

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm">

        <div className="flex flex-col items-center text-center">

          <div className="rounded-xl bg-primary p-3 text-white">
            <Building2 size={28} />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-primary">
            CoproVote
          </h1>

       
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Connectez votre portefeuille pour accéder à votre espace personnel.
          </p>

          <div className="mt-8 w-full">

            {!isConnected ? (
              <button
                onClick={() => open()}
                className="w-full flex items-center justify-center gap-3 rounded-xl bg-primary px-5 py-3.5 font-semibold text-white transition hover:opacity-90"
              >
                <Wallet size={19} />
                Connecter mon portefeuille
              </button>
            ) : (
              <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                <LoaderCircle size={18} className="animate-spin" />
                Portefeuille connecté
              </div>
            )}

            {chargement && (
              <div className="mt-5 flex items-center justify-center gap-2 text-sm text-slate-500">
                <LoaderCircle size={18} className="animate-spin" />
                Vérification de votre accès...
              </div>
            )}

            {erreur && (
              <div className="mt-5 flex items-start gap-2 rounded-lg bg-red-50 p-4 text-left text-sm text-red-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{erreur}</p>
              </div>
            )}

          </div>

        </div>
      </div>
    </main>
  )
}
