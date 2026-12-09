import { useEffect, useState } from 'react'
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react'
import { chargerResolutions } from '../../blockchain/resolutions'

function nombre(value) {
  return Number(value).toLocaleString('fr-FR')
}

export default function Resultats() {
  const { isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [resolutions, setResolutions] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  async function charger() {
    try {
      setChargement(true)
      setErreur('')
      const donnees = await chargerResolutions(walletProvider)
      setResolutions(donnees)
    } catch (error) {
      console.error(error)
      setErreur(error.shortMessage || error.message || 'Impossible de charger les résultats.')
    } finally {
      setChargement(false)
    }
  }

  useEffect(() => {
    if (isConnected && walletProvider) charger()
    else setChargement(false)
  }, [isConnected, walletProvider])

  if (!isConnected) {
    return (
      <p className="text-sm text-gray-500">
        Connectez votre portefeuille pour consulter les résultats.
      </p>
    )
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-gray-900">
        Résultats des votes
      </h1>

      {chargement && (
        <p className="text-sm text-gray-500">Chargement...</p>
      )}

      {erreur && (
        <p className="text-sm text-red-600">{erreur}</p>
      )}

      {!chargement && !erreur && resolutions.length === 0 && (
        <p className="py-6 text-sm text-gray-500">
          Aucune résolution n'a encore été créée.
        </p>
      )}

      {!chargement && !erreur && resolutions.length > 0 && (
        <section>
          <div className="divide-y divide-gray-100">
            {resolutions.map((resolution) => {
              const total =
                Number(resolution.pour) +
                Number(resolution.contre) +
                Number(resolution.abstention)

              const votes = [
                {
                  label: 'Pour',
                  valeur: resolution.pour,
                  couleur: 'bg-green-600',
                  texte: 'text-green-700',
                },
                {
                  label: 'Contre',
                  valeur: resolution.contre,
                  couleur: 'bg-red-600',
                  texte: 'text-red-700',
                },
                {
                  label: 'Abstention',
                  valeur: resolution.abstention,
                  couleur: 'bg-gray-400',
                  texte: 'text-gray-600',
                },
              ]

              return (
                <div key={resolution.id} className="py-6 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-gray-400">
                      Résolution #{resolution.id}
                    </p>

                    {!resolution.cloturee ? (
                      <span className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-medium text-blue-700">
                        En cours
                      </span>
                    ) : resolution.approuvee ? (
                      <span className="rounded-full bg-green-100 px-3 py-1.5 text-xs font-medium text-green-700">
                        Approuvée
                      </span>
                    ) : (
                      <span className="rounded-full bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700">
                        Rejetée
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2 font-semibold text-gray-900">
                    {resolution.sujet}
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Article {resolution.majorite === 0 ? '24' : '25'}
                    {' · '}
                    {resolution.votants} votant(s)
                    {' · '}
                    {nombre(resolution.tantiemesExprimes)} tantièmes exprimés
                  </p>

                  <div className="mt-5 space-y-4">
                    {votes.map((vote) => {
                      const pourcentage = total > 0
                        ? Number(vote.valeur) / total * 100
                        : 0

                      return (
                        <div key={vote.label}>
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span className={`font-medium ${vote.texte}`}>
                              {vote.label}
                            </span>
                            <span className="text-gray-600">
                              {nombre(vote.valeur)} tantièmes
                              {' · '}
                              {pourcentage.toFixed(1)} %
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className={`h-full rounded-full ${vote.couleur}`}
                              style={{ width: `${pourcentage}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
