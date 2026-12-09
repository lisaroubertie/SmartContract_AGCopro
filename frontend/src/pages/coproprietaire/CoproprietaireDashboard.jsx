import { useCallback, useEffect, useState } from 'react'
import {
  RefreshCw,
  LoaderCircle,
  Clock3,
  Vote,
  ArrowRight,
  BarChart3,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react'
import { getTokenContract } from '../../blockchain/token'
import { getAssembleeContract } from '../../blockchain/assemblee'

const formaterNombre = (valeur) =>
  Number(valeur).toLocaleString('fr-FR')

export default function CoproprietaireDashboard() {
  const { address, isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [nom, setNom] = useState('')
  const [tantiemes, setTantiemes] = useState('—')
  const [estCoproprietaire, setEstCoproprietaire] = useState(false)
  const [resolution, setResolution] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const chargerDashboard = useCallback(async () => {
    if (!isConnected || !walletProvider || !address) {
      setChargement(false)
      setEstCoproprietaire(false)
      setResolution(null)
      return
    }

    setChargement(true)
    setErreur('')

    try {
      const [token, assemblee] = await Promise.all([
        getTokenContract(walletProvider),
        getAssembleeContract(walletProvider),
      ])

      const [whitelist, nomCopro, nombreTantiemes, idActif] =
        await Promise.all([
          token.whitelist(address),
          token.nomsCoproprietaires(address),
          token.tantiemes(address),
          assemblee.resolutionActive(),
        ])

      setEstCoproprietaire(whitelist)
      setNom(nomCopro)
      setTantiemes(formaterNombre(nombreTantiemes))

      const id = Number(idActif)

      if (id === 0) {
        setResolution(null)
      } else {
        const [resultat, etat, votants, exprimes] = await Promise.all([
          assemblee.consulterResultat(id),
          assemblee.consulterEtat(id),
          assemblee.nombreVotants(id),
          assemblee.totalTantiemesExprimes(id),
        ])

        setResolution({
          id,
          sujet: resultat[0],
          pour: resultat[1],
          contre: resultat[2],
          abstention: resultat[3],
          totalVoix: resultat[5],
          cloturee: resultat[6],
          approuvee: resultat[7],
          etat: Number(etat),
          votants: Number(votants),
          exprimes,
        })
      }
    } catch (error) {
      console.error('Erreur dashboard copropriétaire :', error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'Impossible de récupérer les informations.'
      )
    } finally {
      setChargement(false)
    }
  }, [walletProvider, isConnected, address])

  useEffect(() => {
    chargerDashboard()
  }, [chargerDashboard])

  return (
    <div className="space-y-10">
      {/* En-tête */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-gray-900">
          Mon espace copropriétaire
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
        <p className="text-sm text-orange-700">
          Connectez votre portefeuille pour accéder à votre espace.
        </p>
      )}

      {erreur && (
        <p className="break-words text-sm text-red-600">{erreur}</p>
      )}

      {chargement ? (
        <div className="flex items-center gap-2 py-6 text-sm text-gray-500">
          <LoaderCircle size={18} className="animate-spin" />
          Chargement...
        </div>
      ) : isConnected && (
        <>
          {!estCoproprietaire ? (
            <div className="rounded-lg bg-orange-50 p-4">
              <p className="font-medium text-orange-900">
                Portefeuille non enregistré comme copropriétaire
              </p>
              <p className="mt-2 text-sm text-orange-800">
                Cette adresse ne possède actuellement aucun droit de vote dans la copropriété.
              </p>
              <p className="mt-3 break-all text-xs text-orange-700">
                {address}
              </p>
            </div>
          ) : (
            <>
              {/* Informations du copropriétaire */}
              <section className="space-y-4 border-b border-gray-200 pb-6">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {nom || 'Copropriétaire'}
                  </h2>
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                    Actif
                  </span>
                </div>

                <p className="break-all text-sm text-gray-500">
                  {address}
                </p>

                <div className="grid grid-cols-2 gap-6 pt-2">
                  <div>
                    <p className="text-sm text-gray-500">Mes tantièmes</p>
                    <p className="mt-1 text-2xl font-semibold text-gray-900">
                      {tantiemes}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Statut</p>
                    <p className="mt-1 text-2xl font-semibold text-gray-900">
                      Enregistré
                    </p>
                  </div>
                </div>
              </section>

              {/* Résolution active */}
              <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2 className="font-semibold text-gray-900">
                    Assemblée générale
                  </h2>

                  {resolution && (
                    <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                      resolution.cloturee
                        ? 'bg-gray-100 text-gray-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {resolution.cloturee ? 'Clôturée' : 'Vote en cours'}
                    </span>
                  )}
                </div>

                {!resolution ? (
                  <p className="py-3 text-sm text-gray-500">
                    Aucune résolution disponible pour le moment.
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-gray-400">
                      Résolution #{resolution.id}
                    </p>

                    <h3 className="mt-2 font-medium text-gray-900">
                      {resolution.sujet}
                    </h3>

                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
                      <span>
                        {formaterNombre(resolution.votants)} votant(s)
                      </span>
                      <span>
                        {formaterNombre(resolution.exprimes)} tantièmes exprimés
                      </span>
                    </div>

                    <Link
                      to="/coproprietaire/mes-votes"
                      className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
                    >
                      Accéder à mes votes
                      <ArrowRight size={16} />
                    </Link>
                  </>
                )}
              </section>

              {/* Accès rapides */}
              <section>
                <h2 className="mb-4 font-semibold text-gray-900">
                  Mon espace
                </h2>

                <div className="divide-y divide-gray-100">
                  <LienRapide
                    to="/coproprietaire/mes-votes"
                    icone={Vote}
                    titre="Mes votes"
                    description="Participer aux résolutions"
                  />

                  <LienRapide
                    to="/coproprietaire/resultats"
                    icone={BarChart3}
                    titre="Résultats"
                    description="Consulter les décisions"
                  />
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}

function LienRapide({ to, icone: Icone, titre, description }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-4 py-4 transition-colors hover:text-blue-700"
    >
      <div className="flex items-center gap-3">
        <Icone size={19} className="text-gray-500" />
        <div>
          <h3 className="text-sm font-medium text-gray-900">{titre}</h3>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
      </div>
      <ArrowRight size={16} className="text-gray-400" />
    </Link>
  )
}
