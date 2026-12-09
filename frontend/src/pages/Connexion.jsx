
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  useAppKit,
  useAppKitAccount,
  useAppKitProvider,
} from '@reown/appkit/react'
import {
  Wallet,
  ShieldCheck,
  Vote,
  Building2,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'

import { detecterRole } from '../blockchain/roles'

export default function Connexion() {
  const { open } = useAppKit()
  const { isConnected } = useAppKitAccount()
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

  const adresseCourte = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : ''

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl grid md:grid-cols-2 bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-200">

        {/* PRÉSENTATION */}
        <section className="bg-primary text-white p-10 md:p-14 flex flex-col justify-between min-h-[520px]">
          <div>
            <div className="flex items-center gap-3">
              <div className="bg-white/15 p-3 rounded-xl">
                <Building2 size={26} />
              </div>
              <span className="text-2xl font-bold">
                CoproVote
              </span>
            </div>

            <div className="mt-20">
              <p className="text-blue-200 text-sm font-medium uppercase tracking-widest">
                La copropriété autrement
              </p>

              <h1 className="text-4xl font-bold leading-tight mt-4">
                Gérez et votez en toute confiance.
              </h1>

              <p className="text-blue-100 mt-6 leading-relaxed">
                Une plateforme de gestion des assemblées générales
                basée sur la blockchain Ethereum.
              </p>
            </div>
          </div>

          <div className="space-y-4 mt-12">
            <div className="flex items-center gap-3 text-sm text-blue-100">
              <ShieldCheck size={19} />
              Des votes sécurisés et transparents
            </div>

            <div className="flex items-center gap-3 text-sm text-blue-100">
              <Vote size={19} />
              Un suivi simplifié des décisions
            </div>
          </div>
        </section>

        {/* CONNEXION */}
        <section className="p-10 md:p-14 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto">

            <p className="text-sm font-medium text-accent">
              ESPACE UTILISATEUR
            </p>

            <h2 className="text-3xl font-bold text-primary mt-3">
              Bienvenue sur CoproVote
            </h2>

            <p className="text-slate-500 mt-3 leading-relaxed">
              Connectez votre portefeuille pour accéder à votre
              espace personnel.
            </p>

            <div className="mt-10">

              {!isConnected ? (
                <button
                  onClick={() => open()}
                  className="w-full flex items-center justify-center gap-3 bg-primary text-white py-4 px-5 rounded-xl font-semibold hover:opacity-90 transition"
                >
                  <Wallet size={20} />
                  Connecter mon portefeuille
                </button>
              ) : (
                <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                  <div className="flex items-center gap-2 text-green-700 font-semibold">
                    <ShieldCheck size={19} />
                    Portefeuille connecté
                  </div>

                  <p className="text-sm text-green-800 mt-2">
                    {adresseCourte}
                  </p>
                </div>
              )}

              {chargement && (
                <div className="mt-6 flex items-center justify-center gap-3 text-sm text-slate-600">
                  <LoaderCircle size={19} className="animate-spin" />
                  Vérification de votre rôle sur Sepolia...
                </div>
              )}

              {erreur && (
                <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
                    <AlertCircle size={18} />
                    Accès impossible
                  </div>
                  <p className="text-sm text-red-700 mt-2">
                    {erreur}
                  </p>
                </div>
              )}

              <p className="text-xs text-slate-400 text-center mt-8">
                Connexion sécurisée · Ethereum Sepolia
              </p>

            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
