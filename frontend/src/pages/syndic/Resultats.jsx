
import { useCallback, useEffect, useState } from 'react'
import {
  RefreshCw,
  Vote,
  Users,
  Coins,
  CheckCircle2,
  XCircle,
  Clock3,
  LoaderCircle,
  BarChart3,
  Percent,
} from 'lucide-react'
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react'
import { getAssembleeContract } from '../../blockchain/assemblee'

const formaterNombre = (valeur) =>
  Number(valeur).toLocaleString('fr-FR')

const formaterMajorite = (majorite) =>
  Number(majorite) === 0 ? 'Article 24' : 'Article 25'

const calculerPourcentage = (partie, total) => {
  const p = Number(partie)
  const t = Number(total)

  if (!t || !Number.isFinite(p) || !Number.isFinite(t)) return 0

  return Math.round((p / t) * 100)
}

export default function Resultats() {
  const { isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [resolutions, setResolutions] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const chargerResultats = useCallback(async () => {
    if (!isConnected || !walletProvider) {
      setResolutions([])
      setChargement(false)
      return
    }

    setChargement(true)
    setErreur('')

    try {
      const contrat = await getAssembleeContract(walletProvider)
      const nombre = Number(await contrat.nombreResolutions())

      if (nombre === 0) {
        setResolutions([])
        return
      }

      const donnees = await Promise.all(
        Array.from({ length: nombre }, async (_, index) => {
          const id = index + 1

          const [resultat, etat, votants, exprimes] =
            await Promise.all([
              contrat.consulterResultat(id),
              contrat.consulterEtat(id),
              contrat.nombreVotants(id),
              contrat.totalTantiemesExprimes(id),
            ])

          return {
            id,
            sujet: resultat[0],
            pour: resultat[1],
            contre: resultat[2],
            abstention: resultat[3],
            majorite: Number(resultat[4]),
            totalVoix: resultat[5],
            cloturee: resultat[6],
            approuvee: resultat[7],
            etat: Number(etat),
            votants: Number(votants),
            exprimes,
          }
        })
      )

      setResolutions(donnees.reverse())
    } catch (error) {
      console.error('Erreur de chargement des résultats :', error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'Impossible de récupérer les résultats des votes.'
      )
    } finally {
      setChargement(false)
    }
  }, [walletProvider, isConnected])

  useEffect(() => {
    chargerResultats()
  }, [chargerResultats])

  const totalResolutions = resolutions.length

  const resolues = resolutions.filter((r) => r.cloturee)
  const approuvees = resolues.filter((r) => r.approuvee)
  const rejetees = resolues.filter((r) => !r.approuvee)
  const enCours = resolutions.filter((r) => !r.cloturee)

  const totalVotesExprimes = resolutions.reduce(
    (total, r) => total + Number(r.exprimes),
    0
  )

  const participationMoyenne =
    resolutions.length > 0
      ? Math.round(
          resolutions.reduce((total, r) => {
            return total + calculerPourcentage(r.exprimes, r.totalVoix)
          }, 0) / resolutions.length
        )
      : 0

  return (
    <div className="space-y-8">
      {/* En-tête */}
        <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
            Résultats des votes
        </h1>

        <button
            onClick={chargerResultats}
            disabled={chargement}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
            <RefreshCw
            size={16}
            className={chargement ? 'animate-spin' : ''}
            />
            Actualiser
        </button>
        </div>

      {/* Erreurs */}
      {erreur && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {erreur}
        </div>
      )}

      {!isConnected && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
          Connectez votre portefeuille pour consulter les résultats.
        </div>
      )}

      {/* Indicateurs */}
        <div className="grid grid-cols-2 gap-6 border-b border-gray-200 pb-6 sm:grid-cols-4">
        <Statistique
            titre="Résolutions"
            valeur={totalResolutions}
        />

        <Statistique
            titre="Approuvées"
            valeur={approuvees.length}
        />

        <Statistique
            titre="Rejetées"
            valeur={rejetees.length}
        />

        <Statistique
            titre="Participation moyenne"
            valeur={`${participationMoyenne} %`}
        />
        </div>

      
      {/* Liste des résultats */}
      <section>
        <div className="mb-4">
          <h2 className="font-semibold text-gray-900">
            Détail des résolutions
          </h2>
        </div>

        {chargement ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white p-10 text-sm text-gray-500">
            <LoaderCircle size={18} className="animate-spin" />
            Chargement des résultats...
          </div>
        ) : !isConnected ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
            Connectez votre portefeuille pour afficher les résultats.
          </div>
        ) : resolutions.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <BarChart3
              size={36}
              className="mx-auto mb-3 text-gray-300"
            />
            <p className="font-medium text-gray-700">
              Aucun résultat disponible
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Les résultats apparaîtront ici après la création des résolutions.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {resolutions.map((resolution) => {
              const participation = calculerPourcentage(
                resolution.exprimes,
                resolution.totalVoix
              )

              const totalExprimes = Number(resolution.exprimes)

              const pourcentagePour = calculerPourcentage(
                resolution.pour,
                totalExprimes
              )

              const pourcentageContre = calculerPourcentage(
                resolution.contre,
                totalExprimes
              )

              const pourcentageAbstention = calculerPourcentage(
                resolution.abstention,
                totalExprimes
              )

              return (
                <article
                  key={resolution.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
                >
                  {/* Titre et statut */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-400">
                        RÉSOLUTION #{resolution.id}
                      </p>
                      <h3 className="mt-2 font-semibold text-gray-900">
                        {resolution.sujet}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {formaterMajorite(resolution.majorite)}
                      </p>
                    </div>

                    <StatutResolution resolution={resolution} />
                  </div>

                  {/* Participation */}
                  <div className="mt-6">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-700">
                        Participation
                      </span>
                      <span className="font-semibold text-gray-900">
                        {participation} %
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{
                          width: `${Math.min(participation, 100)}%`,
                        }}
                      />
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      {formaterNombre(resolution.exprimes)} tantièmes exprimés
                      sur {formaterNombre(resolution.totalVoix)} tantièmes.
                    </p>
                  </div>

                  {/* Répartition des votes */}
                  <div className="mt-6">
                    <h4 className="mb-3 text-sm font-medium text-gray-700">
                      Répartition des votes
                    </h4>

                    <div className="space-y-3">
                      <LigneVote
                        label="Pour"
                        valeur={resolution.pour}
                        pourcentage={pourcentagePour}
                        couleur="bg-green-500"
                        texteCouleur="text-green-700"
                      />

                      <LigneVote
                        label="Contre"
                        valeur={resolution.contre}
                        pourcentage={pourcentageContre}
                        couleur="bg-red-500"
                        texteCouleur="text-red-700"
                      />

                      <LigneVote
                        label="Abstention"
                        valeur={resolution.abstention}
                        pourcentage={pourcentageAbstention}
                        couleur="bg-gray-400"
                        texteCouleur="text-gray-700"
                      />
                    </div>
                  </div>

                  {/* Informations complémentaires */}
                  <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-gray-100 pt-4 text-sm text-gray-500">
                    <span className="inline-flex items-center gap-2">
                      <Users size={15} />
                      {formaterNombre(resolution.votants)} votant(s)
                    </span>

                    <span className="inline-flex items-center gap-2">
                      <Coins size={15} />
                      {formaterNombre(resolution.totalVoix)} tantièmes au total
                    </span>
                  </div>

                  {/* Conclusion */}
                  {resolution.cloturee && (
                    <div
                      className={`mt-4 rounded-lg p-4 text-sm ${
                        resolution.approuvee
                          ? 'bg-green-50 text-green-800'
                          : 'bg-red-50 text-red-800'
                      }`}
                    >
                      <p className="font-semibold">
                        {resolution.approuvee
                          ? 'Résolution adoptée'
                          : 'Résolution rejetée'}
                      </p>
                      <p className="mt-1">
                        {resolution.approuvee
                          ? 'La majorité requise a été atteinte.'
                          : 'La majorité requise n’a pas été atteinte.'}
                      </p>
                    </div>
                  )}

                  {!resolution.cloturee && (
                    <div className="mt-4 rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
                      Le vote est toujours ouvert. Le résultat définitif sera disponible après la clôture.
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function Statistique({ titre, valeur }) {
  return (
    <div>
      <p className="text-sm text-gray-500">{titre}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">
        {valeur}
      </p>
    </div>
  )
}

function StatutResolution({ resolution }) {
  if (!resolution.cloturee) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-medium text-blue-700">
        <Clock3 size={14} />
        En cours
      </span>
    )
  }

  if (resolution.approuvee) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-medium text-green-700">
        <CheckCircle2 size={14} />
        Approuvée
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700">
      <XCircle size={14} />
      Rejetée
    </span>
  )
}

function LigneVote({
  label,
  valeur,
  pourcentage,
  couleur,
  texteCouleur,
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="text-gray-600">{label}</span>
        <span className={`font-semibold ${texteCouleur}`}>
          {formaterNombre(valeur)} tantièmes ({pourcentage} %)
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full ${couleur}`}
          style={{ width: `${Math.min(pourcentage, 100)}%` }}
        />
      </div>
    </div>
  )
}
