import { useEffect, useState } from 'react'
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react'
import { CheckCircle2, Clock3 } from 'lucide-react'
import { getAssembleeContract } from '../../blockchain/assemblee'
import { chargerResolutions } from '../../blockchain/resolutions'

export default function Historique() {
  const { address, isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [historique, setHistorique] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  async function charger() {
    try {
      setChargement(true)
      setErreur('')

      const [resolutions, assemblee] = await Promise.all([
        chargerResolutions(walletProvider),
        getAssembleeContract(walletProvider),
      ])

      const resolutionsCloturees = resolutions.filter(
        (resolution) => resolution.cloturee
      )

      const donnees = await Promise.all(
        resolutionsCloturees.map(async (resolution) => ({
          ...resolution,
          aParticipe: await assemblee.aVote(resolution.id, address),
        }))
      )

      setHistorique(donnees)
    } catch (error) {
      console.error(error)
      setErreur(error.shortMessage || error.message || 'Impossible de charger votre historique.')
    } finally {
      setChargement(false)
    }
  }

  useEffect(() => {
    if (isConnected && walletProvider && address) charger()
    else setChargement(false)
  }, [isConnected, walletProvider, address])

  if (!isConnected) {
    return (
      <p className="text-sm text-gray-500">
        Connectez votre portefeuille pour consulter votre historique.
      </p>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Mon historique
        </h1>
      </div>

      {chargement && (
        <p className="text-sm text-gray-500">Chargement...</p>
      )}

      {erreur && (
        <p className="text-sm text-red-600">{erreur}</p>
      )}

      {!chargement && !erreur && historique.length === 0 && (
        <div className="py-8 text-sm text-gray-500">
          <Clock3 size={20} className="mb-3 text-gray-400" />
          Aucune résolution clôturée pour le moment.
        </div>
      )}

      {!chargement && !erreur && historique.length > 0 && (
        <section>
          <h2 className="mb-4 font-semibold text-gray-900">
            Résolutions clôturées
          </h2>

          <div className="divide-y divide-gray-100">
            {historique.map((resolution) => (
              <div
                key={resolution.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-xs text-gray-400">
                    Résolution #{resolution.id}
                  </p>

                  <h3 className="mt-1 font-medium text-gray-900">
                    {resolution.sujet}
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    {resolution.votants} votant(s)
                    {' · '}
                    Article {resolution.majorite === 0 ? '24' : '25'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:justify-end">
                  {resolution.approuvee ? (
                    <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1.5 text-xs font-medium text-green-700">
                      Approuvée
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700">
                      Rejetée
                    </span>
                  )}

                  <span className={`inline-flex items-center gap-1.5 text-sm ${
                    resolution.aParticipe
                      ? 'text-green-700'
                      : 'text-gray-500'
                  }`}>
                    {resolution.aParticipe && (
                      <CheckCircle2 size={15} />
                    )}
                    {resolution.aParticipe
                      ? 'Vous avez participé'
                      : 'Vous n’avez pas voté'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}