import { useEffect, useState } from 'react'
import { useAppKitAccount, useAppKitProvider } from '@reown/appkit/react'
import { CheckCircle2, Clock3, LoaderCircle } from 'lucide-react'
import { getTokenContract } from '../../blockchain/token'
import {
  ASSEMBLEE_ADDRESS,
  getAssembleeContract,
} from '../../blockchain/assemblee'

const CHOIX = [
  { valeur: 0, label: 'Pour' },
  { valeur: 1, label: 'Contre' },
  { valeur: 2, label: 'Abstention' },
]

export default function MesVotes() {
  const { address, isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [chargement, setChargement] = useState(true)
  const [envoi, setEnvoi] = useState(false)
  const [resolution, setResolution] = useState(null)
  const [aDejaVote, setADejaVote] = useState(false)
  const [tantiemes, setTantiemes] = useState(0n)
  const [choix, setChoix] = useState(null)
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')

  async function chargerDonnees() {
    if (!isConnected || !walletProvider || !address) {
      setChargement(false)
      return
    }

    try {
      setChargement(true)
      setErreur('')

      const token = await getTokenContract(walletProvider)
      const assemblee = await getAssembleeContract(walletProvider)

      const estInscrit = await token.whitelist(address)

      if (!estInscrit) {
        setResolution(null)
        setErreur('Ce portefeuille ne correspond pas à un copropriétaire enregistré.')
        return
      }

      const [idActif, nombreTantiemes] = await Promise.all([
        assemblee.resolutionActive(),
        token.tantiemes(address),
      ])

      setTantiemes(nombreTantiemes)

      if (idActif === 0n) {
        setResolution(null)
        setADejaVote(false)
        return
      }

      const resultat = await assemblee.consulterResultat(idActif)
      const dejaVote = await assemblee.aVote(idActif, address)

      setResolution({
        id: Number(idActif),
        sujet: resultat.sujet,
        majorite: Number(resultat.majorite),
        cloturee: resultat.cloturee,
        approuvee: resultat.approuvee,
      })
      setADejaVote(dejaVote)
    } catch (error) {
      console.error(error)
      setErreur(error.shortMessage || error.message || 'Impossible de charger les votes.')
    } finally {
      setChargement(false)
    }
  }

  useEffect(() => {
    chargerDonnees()
  }, [address, isConnected, walletProvider])

  async function voter() {
    if (choix === null || !resolution || !walletProvider) return

    try {
      setEnvoi(true)
      setErreur('')
      setMessage('')

      const token = await getTokenContract(walletProvider, true)
      const assemblee = await getAssembleeContract(walletProvider, true)

      // Vérification de l'autorisation donnée au contrat de vote
      const autorisation = await token.allowance(address, ASSEMBLEE_ADDRESS)

      if (autorisation < tantiemes) {
        setMessage('Autorisation des tantièmes en attente...')
        const approbation = await token.approve(ASSEMBLEE_ADDRESS, tantiemes)
        await approbation.wait()
      }

      setMessage('Confirmation du vote dans votre portefeuille...')
      const transaction = await assemblee.voter(resolution.id, choix)
      await transaction.wait()

      setMessage('Votre vote a bien été enregistré !')
      setChoix(null)
      await chargerDonnees()
    } catch (error) {
      console.error(error)
      setErreur(
        error.reason ||
        error.shortMessage ||
        error.message ||
        'Une erreur est survenue pendant le vote.'
      )
      setMessage('')
    } finally {
      setEnvoi(false)
    }
  }

  if (chargement) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-gray-500">
        <LoaderCircle size={18} className="animate-spin" />
        Chargement...
      </div>
    )
  }

  if (!isConnected) {
    return (
      <p className="text-sm text-gray-500">
        Connectez votre portefeuille pour accéder à vos votes.
      </p>
    )
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-gray-900">
        Mes votes
      </h1>

      {erreur && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {erreur}
        </p>
      )}

      {message && (
        <p className={`rounded-lg p-3 text-sm ${
          message.includes('bien été enregistré')
            ? 'bg-green-50 text-green-700'
            : 'bg-blue-50 text-blue-700'
        }`}>
          {message}
        </p>
      )}

      {!resolution && !erreur && (
        <div className="py-8">
          <Clock3 size={22} className="mb-3 text-gray-400" />
          <h2 className="font-medium text-gray-900">
            Aucune résolution active
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Aucune résolution n'est actuellement ouverte au vote.
          </p>
        </div>
      )}

      {resolution && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-gray-400">
              Résolution #{resolution.id}
            </p>

            <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              resolution.cloturee
                ? 'bg-gray-100 text-gray-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {resolution.cloturee ? 'Clôturée' : 'Vote ouvert'}
            </span>
          </div>

          <h2 className="mt-3 text-lg font-semibold text-gray-900">
            {resolution.sujet}
          </h2>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
            <span>
              Majorité : Article {resolution.majorite === 0 ? '24' : '25'}
            </span>
            <span>
              Votre pouvoir de vote : <strong className="font-medium text-gray-700">{tantiemes.toString()} tantièmes</strong>
            </span>
          </div>

          {resolution.cloturee ? (
            <p className="mt-6 text-sm text-gray-500">
              Cette résolution est clôturée. Consultez la page Résultats pour connaître son issue.
            </p>
          ) : aDejaVote ? (
            <div className="mt-6 flex items-center gap-2 border-t border-gray-100 pt-5 text-sm text-green-700">
              <CheckCircle2 size={18} />
              Votre vote a déjà été enregistré.
            </div>
          ) : (
            <div className="mt-7 border-t border-gray-100 pt-5">
              <h3 className="mb-4 font-medium text-gray-900">
                Votre choix
              </h3>

              <div className="grid gap-3 sm:grid-cols-3">
                {CHOIX.map((option) => (
                  <button
                    key={option.valeur}
                    type="button"
                    onClick={() => setChoix(option.valeur)}
                    disabled={envoi}
                    className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
                      choix === option.valeur
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={voter}
                disabled={choix === null || envoi}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {envoi && <LoaderCircle className="animate-spin" size={18} />}
                {envoi ? 'Transaction en cours...' : 'Confirmer mon vote'}
              </button>

              <p className="mt-4 text-xs text-gray-500">
                Une autorisation de vos tantièmes peut être demandée avant l'enregistrement du vote. Les transactions sont confirmées depuis votre portefeuille.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
