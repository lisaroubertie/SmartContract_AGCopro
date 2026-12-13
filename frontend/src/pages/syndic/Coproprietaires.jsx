
import { useCallback, useEffect, useState } from 'react'
import {
  Users,
  UserPlus,
  ArrowLeftRight,
  Wallet,
  Search,
  Plus,
  RefreshCw,
} from 'lucide-react'
import {
  useAppKitAccount,
  useAppKitProvider,
} from '@reown/appkit/react'
import {
  getTokenContract,
  getTokenReadContract,
} from '../../blockchain/token'

const BLOC_DEPLOIEMENT = 12302819
const TAILLE_LOT = 1000


async function recupererEvenementsParLots(contrat, dernierBloc) {
  const ajouts = []
  const transferts = []
  const suppressions = []

  const provider = contrat.runner.provider
  const adresse = await contrat.getAddress()

  // Les trois types d'événements dans une seule recherche
  const topics = [
    contrat.interface.getEvent('CoproprietaireAjoute').topicHash,
    contrat.interface.getEvent('TantiemesTransferes').topicHash,
    contrat.interface.getEvent('CoproprietaireSupprime').topicHash
  ]

  for (
    let debut = BLOC_DEPLOIEMENT;
    debut <= dernierBloc;
    debut += TAILLE_LOT
  ) {
    const fin = Math.min(debut + TAILLE_LOT - 1, dernierBloc)

    const logs = await provider.getLogs({
      address: adresse,
      fromBlock: debut,
      toBlock: fin,
      topics: [topics]
    })

    for (const log of logs) {
      const evenement = contrat.interface.parseLog(log)

      if (!evenement) continue

      const resultat = { args: evenement.args }

      if (evenement.name === 'CoproprietaireAjoute') {
        ajouts.push(resultat)
      } else if (evenement.name === 'TantiemesTransferes') {
        transferts.push(resultat)
      } else if (evenement.name === 'CoproprietaireSupprime') {
        suppressions.push(resultat)
      }
    }
  }

  return { ajouts, transferts, suppressions }
}



export default function Coproprietaires() {
  const { address, isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')

  const [coproprietaires, setCoproprietaires] = useState([])
  const [nombreEnregistre, setNombreEnregistre] = useState(0)
  const [recherche, setRecherche] = useState('')

  const [nouveauNom, setNouveauNom] = useState('')
  const [nouvelleAdresse, setNouvelleAdresse] = useState('')
  const [nouveauxTantiemes, setNouveauxTantiemes] = useState('')

  const [expediteur, setExpediteur] = useState('')
  const [destinataire, setDestinataire] = useState('')
  const [montant, setMontant] = useState('')

  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(true)
  const [transactionEnCours, setTransactionEnCours] = useState(false)

  // Récupération des copropriétaires depuis la blockchain
  const chargerCoproprietaires = useCallback(async () => {
    if (!walletProvider || !isConnected) {
      setCoproprietaires([])
      setNombreEnregistre(0)
      setChargement(false)
      return
    }

    setChargement(true)
    setErreur('')

    try {
      const contrat = getTokenReadContract()
      const dernierBloc = await contrat.runner.provider.getBlockNumber()

      // Définition des filtres d'événements
      const filtreAjout = contrat.filters.CoproprietaireAjoute()
      const filtreTransfert = contrat.filters.TantiemesTransferes()
      const filtreSuppression = contrat.filters.CoproprietaireSupprime()

      // Récupération séquentielle des événements
      const { ajouts, transferts, suppressions } =
        await recupererEvenementsParLots(contrat, dernierBloc)

      const adresses = new Set()

      ajouts.forEach((event) => {
        adresses.add(event.args.coproprietaire.toLowerCase())
      })

      transferts.forEach((event) => {
        adresses.add(event.args.ancienCoproprietaire.toLowerCase())
        adresses.add(event.args.nouveauCoproprietaire.toLowerCase())
      })

      suppressions.forEach((event) => {
        adresses.add(event.args.coproprietaire.toLowerCase())
      })

      // Vérification de l'état actuel de chaque adresse
      const membres = await Promise.all(
        [...adresses].map(async (adresse) => {
          const [estEnregistre, tantiemes, nom] = await Promise.all([
            contrat.whitelist(adresse),
            contrat.tantiemes(adresse),
            contrat.nomsCoproprietaires(adresse),
          ])

          if (!estEnregistre) return null

          return {
            id: adresse,
            adresse,
            nom,
            tantiemes: Number(tantiemes),
          }
        })
      )

      const actifs = membres
        .filter(Boolean)
        .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))

      const nombre = await contrat.nombreCoproprietaires()

      setCoproprietaires(actifs)
      setNombreEnregistre(Number(nombre))

    } catch (error) {
      console.error('Erreur de chargement des copropriétaires :', error)
      setErreur(
        error.shortMessage ||
        error.reason ||
        error.message ||
        'Impossible de récupérer les données du contrat.'
      )
    } finally {
      setChargement(false)
    }
  }, [walletProvider, isConnected])


  useEffect(() => {
    chargerCoproprietaires()
  }, [chargerCoproprietaires])

  const totalTantiemes = coproprietaires.reduce(
    (total, coproprietaire) => total + coproprietaire.tantiemes,
    0
  )

  const coproprietairesFiltres = coproprietaires.filter((coproprietaire) =>
    `${coproprietaire.nom} ${coproprietaire.adresse}`
      .toLowerCase()
      .includes(recherche.toLowerCase())
  )

  function afficherAdresse(adresse) {
    return `${adresse.slice(0, 6)}...${adresse.slice(-4)}`
  }

  function messageErreur(error) {
    if (error.code === 'ACTION_REJECTED' || error.code === 4001) {
      return 'Transaction refusée dans le portefeuille.'
    }

    return (
      error.shortMessage ||
      error.reason ||
      error.message ||
      'Une erreur est survenue.'
    )
  }

  // Ajout réel d'un copropriétaire
  async function ajouterCoproprietaire(e) {
    e.preventDefault()
    setMessage('')
    setErreur('')

    const tantiemes = Number(nouveauxTantiemes)

    if (!nouveauNom.trim() || !nouvelleAdresse.trim()) {
      setErreur('Veuillez renseigner le nom et l’adresse.')
      return
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(nouvelleAdresse)) {
      setErreur('Veuillez saisir une adresse Ethereum valide.')
      return
    }

    if (!Number.isInteger(tantiemes) || tantiemes < 0) {
      setErreur('Les tantièmes doivent être un nombre entier positif ou nul.')
      return
    }

    if (
      coproprietaires.some(
        (coproprietaire) =>
          coproprietaire.adresse.toLowerCase() === nouvelleAdresse.toLowerCase()
      )
    ) {
      setErreur('Cette adresse est déjà enregistrée.')
      return
    }

    try {
      setTransactionEnCours(true)

      const contrat = await getTokenContract(walletProvider, true)

      const transaction = await contrat.ajouterCoproprietaire(
        nouvelleAdresse,
        nouveauNom.trim(),
        tantiemes
      )

      setMessage('Transaction envoyée. En attente de confirmation...')
      await transaction.wait()

      setNouveauNom('')
      setNouvelleAdresse('')
      setNouveauxTantiemes('')

      await chargerCoproprietaires()
      setMessage('Le copropriétaire a bien été ajouté sur la blockchain.')
    } catch (error) {
      console.error(error)
      setErreur(messageErreur(error))
    } finally {
      setTransactionEnCours(false)
    }
  }

  // Transfert réel de tantièmes
  async function transfererTantiemes(e) {
    e.preventDefault()
    setMessage('')
    setErreur('')

    const nombre = Number(montant)

    if (!expediteur || !destinataire || expediteur === destinataire) {
      setErreur('Veuillez sélectionner deux copropriétaires différents.')
      return
    }

    if (!Number.isInteger(nombre) || nombre <= 0) {
      setErreur('Le montant doit être un nombre entier supérieur à zéro.')
      return
    }

    const source = coproprietaires.find(
      (coproprietaire) => coproprietaire.adresse === expediteur
    )

    if (!source || source.tantiemes < nombre) {
      setErreur('Le copropriétaire ne possède pas assez de tantièmes.')
      return
    }

    try {
      setTransactionEnCours(true)

      const contrat = await getTokenContract(walletProvider, true)

      const transaction = await contrat.transfererTantiemes(
        expediteur,
        destinataire,
        nombre,
        ''
      )

      setMessage('Transaction envoyée. En attente de confirmation...')
      await transaction.wait()

      setMontant('')
      setExpediteur('')
      setDestinataire('')

      await chargerCoproprietaires()
      setMessage('Le transfert de tantièmes a bien été effectué.')
    } catch (error) {
      console.error(error)
      setErreur(messageErreur(error))
    } finally {
      setTransactionEnCours(false)
    }
  }

  if (!isConnected) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-primary">Copropriétaires</h1>
        <p className="text-slate-500">
          Connectez votre portefeuille pour consulter les données de la copropriété.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* EN-TÊTE */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-primary">
            Copropriétaires
          </h1>
        </div>

        <button
          type="button"
          onClick={chargerCoproprietaires}
          disabled={chargement || transactionEnCours}
          className="flex items-center justify-center gap-2 border border-slate-200 rounded-xl px-4 py-2.5 text-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={chargement ? 'animate-spin' : ''} />
          Actualiser
        </button>
      </div>

      {/* INDICATEURS */}
      <div className="grid grid-cols-2 gap-6 border-b border-gray-200 pb-6">
        <div>
          <p className="text-sm text-gray-500">Copropriétaires enregistrés</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {nombreEnregistre}
          </p>
        </div>

        <div>
          <p className="text-sm text-gray-500">Total des tantièmes</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {totalTantiemes.toLocaleString('fr-FR')}
          </p>
        </div>
      </div>

      {/* MESSAGES */}
      {message && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl p-4 text-sm">
          {message}
        </div>
      )}

      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
          {erreur}
        </div>
      )}

      {/* LISTE */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-semibold text-primary">
              Liste des copropriétaires
            </h2>
          </div>

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Rechercher..."
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="w-full sm:w-64 pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400"
            />
          </div>
        </div>

        {chargement ? (
          <p className="py-8 text-center text-slate-500">
            Récupération des données depuis Sepolia...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-3 font-medium">Nom</th>
                  <th className="py-3 px-3 font-medium">Adresse Ethereum</th>
                  <th className="py-3 px-3 font-medium text-right">Tantièmes</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {coproprietairesFiltres.map((coproprietaire) => (
                  <tr key={coproprietaire.id} className="hover:bg-slate-50">
                    <td className="py-4 px-3 font-medium text-primary">
                      {coproprietaire.nom}
                    </td>
                    <td className="py-4 px-3 text-slate-500 font-mono">
                      {afficherAdresse(coproprietaire.adresse)}
                    </td>
                    <td className="py-4 px-3 text-right font-semibold text-primary">
                      {coproprietaire.tantiemes.toLocaleString('fr-FR')}
                    </td>
                  </tr>
                ))}

                {coproprietairesFiltres.length === 0 && (
                  <tr>
                    <td colSpan="3" className="py-8 text-center text-slate-500">
                      Aucun copropriétaire trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* FORMULAIRES */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* AJOUT */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="mb-6 font-semibold text-gray-900">
            Ajouter un copropriétaire
          </h2>

          <form onSubmit={ajouterCoproprietaire} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Nom et prénom
              </label>
              <input
                type="text"
                value={nouveauNom}
                onChange={(e) => setNouveauNom(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-400"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Adresse du portefeuille
              </label>
              <input
                type="text"
                value={nouvelleAdresse}
                onChange={(e) => setNouvelleAdresse(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono outline-none focus:border-blue-400"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Nombre de tantièmes
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={nouveauxTantiemes}
                onChange={(e) => setNouveauxTantiemes(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-400"
                required
              />
            </div>

            <button
              type="submit"
              disabled={transactionEnCours}
              className="w-full rounded-lg bg-primary py-3 text-sm font-medium text-white hover:bg-primary-light disabled:opacity-50"
            >
              {transactionEnCours ? 'Transaction en cours...' : 'Ajouter le copropriétaire'}
            </button>
          </form>
        </section>

        {/* TRANSFERT */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="mb-6 font-semibold text-gray-900">
            Transférer des tantièmes
          </h2>

          <form onSubmit={transfererTantiemes} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Depuis
              </label>
              <select
                value={expediteur}
                onChange={(e) => setExpediteur(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-blue-400"
                required
              >
                <option value="">Choisir un copropriétaire</option>
                {coproprietaires.map((coproprietaire) => (
                  <option key={coproprietaire.id} value={coproprietaire.adresse}>
                    {coproprietaire.nom} — {coproprietaire.tantiemes} tantièmes
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Vers
              </label>
              <select
                value={destinataire}
                onChange={(e) => setDestinataire(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-blue-400"
                required
              >
                <option value="">Choisir un copropriétaire</option>
                {coproprietaires
                  .filter((coproprietaire) => coproprietaire.adresse !== expediteur)
                  .map((coproprietaire) => (
                    <option key={coproprietaire.id} value={coproprietaire.adresse}>
                      {coproprietaire.nom}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Nombre de tantièmes à transférer
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-400"
                required
              />
            </div>

            <button
              type="submit"
              disabled={transactionEnCours}
              className="w-full flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-3 text-sm font-medium hover:bg-primary-light disabled:opacity-50"
            >
              {transactionEnCours ? 'Transaction en cours...' : 'Effectuer le transfert'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
