
import { useCallback, useEffect, useState } from 'react'
import {
  Plus,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock3,
  Coins,
  Users,
  LoaderCircle,
  Lock,
  RotateCcw,
} from 'lucide-react'
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react'
import { getAssembleeContract } from '../../blockchain/assemblee'

const formaterNombre = (valeur) =>
  Number(valeur).toLocaleString('fr-FR')

const formaterMajorite = (majorite) =>
  Number(majorite) === 0 ? 'Article 24' : 'Article 25'

export default function Assemblees() {
  const { isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [resolutions, setResolutions] = useState([])
  const [sujet, setSujet] = useState('')
  const [majorite, setMajorite] = useState('0')
  const [chargement, setChargement] = useState(true)
  const [actionEnCours, setActionEnCours] = useState('')
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')

  const chargerResolutions = useCallback(async () => {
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

          const [resultat, etat, votants, remboursementTermine] =
            await Promise.all([
              contrat.consulterResultat(id),
              contrat.consulterEtat(id),
              contrat.nombreVotants(id),
              contrat.remboursementTermine(id),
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
            remboursementTermine,
          }
        })
      )

      setResolutions(donnees.reverse())
    } catch (error) {
      console.error('Erreur de chargement des assemblées :', error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'Impossible de récupérer les résolutions.'
      )
    } finally {
      setChargement(false)
    }
  }, [walletProvider, isConnected])

  useEffect(() => {
    chargerResolutions()
  }, [chargerResolutions])

  const derniereResolution = resolutions[0]

  const peutCreer =
    !derniereResolution ||
    (derniereResolution.cloturee &&
      derniereResolution.remboursementTermine)

  const creerResolution = async (event) => {
    event.preventDefault()

    if (!sujet.trim()) {
      setErreur('Veuillez saisir le sujet de la résolution.')
      return
    }

    setActionEnCours('creation')
    setErreur('')
    setMessage('')

    try {
      const contrat = await getAssembleeContract(walletProvider, true)

      const transaction = await contrat.creerResolution(
        sujet.trim(),
        Number(majorite)
      )

      await transaction.wait()

      setSujet('')
      setMessage('La résolution a bien été créée sur la blockchain.')
      await chargerResolutions()
    } catch (error) {
      console.error('Erreur de création :', error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'La création de la résolution a échoué.'
      )
    } finally {
      setActionEnCours('')
    }
  }

  const cloturerResolution = async (id) => {
    setActionEnCours(`cloture-${id}`)
    setErreur('')
    setMessage('')

    try {
      const contrat = await getAssembleeContract(walletProvider, true)

      const transaction = await contrat.cloturerResolution(id)
      await transaction.wait()

      setMessage(
        `La résolution #${id} a été clôturée. Le premier lot de remboursements a été traité automatiquement.`
      )

      await chargerResolutions()
    } catch (error) {
      console.error('Erreur de clôture :', error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'La clôture de la résolution a échoué.'
      )
    } finally {
      setActionEnCours('')
    }
  }

  const rembourserLot = async (id) => {
    setActionEnCours(`remboursement-${id}`)
    setErreur('')
    setMessage('')

    try {
      const contrat = await getAssembleeContract(walletProvider, true)

      const transaction = await contrat.rembourserLot(id, 20)
      await transaction.wait()

      setMessage(
        `Un lot de remboursements de la résolution #${id} a été traité.`
      )

      await chargerResolutions()
    } catch (error) {
      console.error('Erreur de remboursement :', error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'Le remboursement du lot a échoué.'
      )
    } finally {
      setActionEnCours('')
    }
  }

  if (!isConnected) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">
          Gestion des assemblées
        </h1>
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-5 text-sm text-orange-800">
          Connectez votre portefeuille pour gérer les résolutions.
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* En-tête */}
        <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">
            Assemblées générales
        </h1>

        <button
            onClick={chargerResolutions}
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

      {/* Messages */}
      {erreur && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {erreur}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      {/* Création */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="mb-5 font-semibold text-gray-900">
            Créer une résolution
        </h2>

        {!peutCreer && (
          <div className="mb-5 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
            La résolution précédente doit être clôturée et ses remboursements terminés avant d'en créer une nouvelle.
          </div>
        )}

        <form onSubmit={creerResolution} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Sujet de la résolution
            </label>
            <textarea
              value={sujet}
              onChange={(event) => setSujet(event.target.value)}
              rows={3}
              maxLength={500}
              disabled={!peutCreer || actionEnCours !== ''}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Type de majorité
            </label>
            <select
              value={majorite}
              onChange={(event) => setMajorite(event.target.value)}
              disabled={!peutCreer || actionEnCours !== ''}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
            >
              <option value="0">
                Article 24 – Majorité des voix exprimées
              </option>
              <option value="1">
                Article 25 – Majorité absolue
              </option>
            </select>
          </div>

          <button
            type="submit"
            disabled={!peutCreer || !sujet.trim() || actionEnCours !== ''}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {actionEnCours === 'creation' ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                Création en cours...
              </>
            ) : (
              <>
                <Plus size={16} />
                Créer la résolution
              </>
            )}
          </button>
        </form>
      </section>

      {/* Liste des résolutions */}
      <section>
        <div className="mb-4">
        <h2 className="font-semibold text-gray-900">
            Toutes les résolutions
        </h2>
        </div>

        {chargement ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white p-10 text-sm text-gray-500">
            <LoaderCircle size={18} className="animate-spin" />
            Chargement des résolutions...
          </div>
        ) : resolutions.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <CalendarDays
              size={34}
              className="mx-auto mb-3 text-gray-300"
            />
            <p className="font-medium text-gray-700">
              Aucune résolution enregistrée
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Crée ta première résolution pour commencer.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {resolutions.map((resolution) => {
              const statut = resolution.etat === 0
                ? {
                    label: 'En cours',
                    classe: 'bg-blue-100 text-blue-700',
                    Icone: Clock3,
                  }
                : resolution.etat === 1
                  ? {
                      label: 'Approuvée',
                      classe: 'bg-green-100 text-green-700',
                      Icone: CheckCircle2,
                    }
                  : {
                      label: 'Rejetée',
                      classe: 'bg-red-100 text-red-700',
                      Icone: XCircle,
                    }

              const IconeStatut = statut.Icone

              return (
                <article
                  key={resolution.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-gray-400">
                          RÉSOLUTION #{resolution.id}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${statut.classe}`}
                        >
                          <IconeStatut size={13} />
                          {statut.label}
                        </span>
                      </div>

                      <h3 className="font-semibold text-gray-900">
                        {resolution.sujet}
                      </h3>

                      <p className="mt-2 text-sm text-gray-500">
                        {formaterMajorite(resolution.majorite)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                        <span>
                            {formaterNombre(resolution.votants)} votant(s)
                        </span>

                        <span>
                            {formaterNombre(
                            BigInt(resolution.pour) +
                            BigInt(resolution.contre) +
                            BigInt(resolution.abstention)
                            )} tantièmes exprimés
                        </span>
                        </div>
                  </div>

                  {/* Résultats */}
                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-green-50 p-3">
                      <p className="text-xs text-green-700">Pour</p>
                      <p className="mt-1 text-lg font-bold text-green-800">
                        {formaterNombre(resolution.pour)}
                      </p>
                    </div>

                    <div className="rounded-lg bg-red-50 p-3">
                      <p className="text-xs text-red-700">Contre</p>
                      <p className="mt-1 text-lg font-bold text-red-800">
                        {formaterNombre(resolution.contre)}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gray-100 p-3">
                      <p className="text-xs text-gray-600">Abstention</p>
                      <p className="mt-1 text-lg font-bold text-gray-800">
                        {formaterNombre(resolution.abstention)}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
                    {!resolution.cloturee ? (
                      <button
                        onClick={() => cloturerResolution(resolution.id)}
                        disabled={actionEnCours !== ''}
                        className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
                      >
                        {actionEnCours === `cloture-${resolution.id}` ? (
                          <LoaderCircle size={15} className="animate-spin" />
                        ) : (
                          <Lock size={15} />
                        )}
                        Clôturer la résolution
                      </button>
                    ) : resolution.remboursementTermine ? (
                      <span className="inline-flex items-center gap-2 text-sm font-medium text-green-700">
                        <CheckCircle2 size={16} />
                        Tous les tantièmes ont été restitués
                      </span>
                    ) : (
                      <button
                        onClick={() => rembourserLot(resolution.id)}
                        disabled={actionEnCours !== ''}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {actionEnCours === `remboursement-${resolution.id}` ? (
                          <LoaderCircle size={15} className="animate-spin" />
                        ) : (
                          <RotateCcw size={15} />
                        )}
                        Rembourser le prochain lot (20)
                      </button>
                    )}

                    {resolution.cloturee && (
                      <span className="text-xs text-gray-500">
                        {resolution.approuvee
                          ? 'Résolution adoptée'
                          : 'Résolution non adoptée'}
                      </span>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
