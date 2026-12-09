
import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react'
import { getTokenContract } from '../../blockchain/token'
import { getAssembleeContract } from '../../blockchain/assemblee'

const formaterNombre = (valeur) =>
  Number(valeur).toLocaleString('fr-FR')

const formaterMajorite = (majorite) =>
  Number(majorite) === 0 ? 'Article 24' : 'Article 25'

export default function SyndicDashboard() {
  const { isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [statistiques, setStatistiques] = useState({
    coproprietaires: '—',
    tantiemes: '—',
    resolutions: '—',
    enCours: '—',
  })

  const [dernieresResolutions, setDernieresResolutions] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const chargerDashboard = useCallback(async () => {
    if (!isConnected || !walletProvider) {
      setChargement(false)
      return
    }

    try {
      setChargement(true)
      setErreur('')

      const [token, assemblee] = await Promise.all([
        getTokenContract(walletProvider),
        getAssembleeContract(walletProvider),
      ])

      const [nombreCopros, total, nombre] = await Promise.all([
        token.nombreCoproprietaires(),
        token.totalSupply(),
        assemblee.nombreResolutions(),
      ])

      const nombreTotal = Number(nombre)
      const resolutions = await Promise.all(
        Array.from({ length: nombreTotal }, async (_, index) => {
          const id = index + 1

          const [resultat, etat, votants] = await Promise.all([
            assemblee.consulterResultat(id),
            assemblee.consulterEtat(id),
            assemblee.nombreVotants(id),
          ])

          return {
            id,
            sujet: resultat[0],
            pour: resultat[1],
            contre: resultat[2],
            abstention: resultat[3],
            majorite: resultat[4],
            etat: Number(etat),
            votants: Number(votants),
          }
        })
      )

      const enCours = resolutions.filter((r) => r.etat === 0)

      setStatistiques({
        coproprietaires: formaterNombre(nombreCopros),
        tantiemes: formaterNombre(total),
        resolutions: formaterNombre(nombre),
        enCours: formaterNombre(enCours.length),
      })

      setDernieresResolutions(
        resolutions.sort((a, b) => b.id - a.id).slice(0, 5)
      )
    } catch (error) {
      console.error(error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'Impossible de charger les données.'
      )
    } finally {
      setChargement(false)
    }
  }, [walletProvider, isConnected])

  useEffect(() => {
    chargerDashboard()
  }, [chargerDashboard])

  const indicateurs = [
    { label: 'Copropriétaires', value: statistiques.coproprietaires },
    { label: 'Tantièmes', value: statistiques.tantiemes },
    { label: 'Résolutions', value: statistiques.resolutions },
    { label: 'En cours', value: statistiques.enCours },
  ]

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">
          Tableau de bord
        </h1>

        <button
          onClick={chargerDashboard}
          disabled={chargement}
          title="Actualiser"
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={chargement ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {!isConnected && (
        <p className="text-sm text-gray-500">
          Connectez votre portefeuille pour consulter les données.
        </p>
      )}

      {erreur && (
        <p className="text-sm text-red-600 break-words">{erreur}</p>
      )}

      <div className="grid grid-cols-2 gap-6 border-b border-gray-200 pb-8 sm:grid-cols-4">
        {indicateurs.map((item) => (
          <div key={item.label}>
            <p className="text-2xl font-semibold text-gray-900">
              {item.value}
            </p>
            <p className="mt-1 text-sm text-gray-500">{item.label}</p>
          </div>
        ))}
      </div>
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Dernières résolutions
            </h2>
          </div>

          {chargement ? (
            <p className="text-sm text-gray-500">Chargement...</p>
          ) : !isConnected ? (
            <p className="text-sm text-gray-500">
              Connectez votre portefeuille pour afficher les résolutions.
            </p>
          ) : dernieresResolutions.length === 0 ? (
            <div className="py-6 text-sm text-gray-500">
              Aucune résolution pour le moment.{' '}
              <Link
                to="/syndic/assemblees"
                className="text-blue-600 hover:underline"
              >
                Créer une résolution
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {dernieresResolutions.map((resolution) => (
                <div
                  key={resolution.id}
                  className="rounded-xl border border-gray-200 bg-white p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {resolution.sujet}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                        <span>Résolution #{resolution.id}</span>
                        <span>{formaterMajorite(resolution.majorite)}</span>
                        <span>{formaterNombre(resolution.votants)} votant(s)</span>
                      </div>
                    </div>

                    {resolution.etat === 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-medium text-blue-700">
                      <Clock3 size={14} />
                      En cours
                    </span>
                  ) : resolution.etat === 1 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-medium text-green-700">
                      Approuvée
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700">
                      Rejetée
                    </span>
                  )}
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-green-50 px-3 py-3">
                      <p className="text-sm text-green-700">Pour</p>
                      <p className="mt-1 font-semibold text-green-800">
                        {formaterNombre(resolution.pour)}
                      </p>
                    </div>

                    <div className="rounded-lg bg-red-50 px-3 py-3">
                      <p className="text-sm text-red-700">Contre</p>
                      <p className="mt-1 font-semibold text-red-800">
                        {formaterNombre(resolution.contre)}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gray-100 px-3 py-3">
                      <p className="text-sm text-gray-600">Abstention</p>
                      <p className="mt-1 font-semibold text-gray-800">
                        {formaterNombre(resolution.abstention)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
    </div>
  )
}
