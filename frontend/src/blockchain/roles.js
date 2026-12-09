
import { BrowserProvider, Contract } from 'ethers'

// Adresse du contrat CoproprieteToken déployé sur Sepolia
const TOKEN_ADDRESS = '0x0f25D873518a9b64c9b15eA07135a21e0623049A'

// Seulement les fonctions nécessaires pour identifier les rôles
const TOKEN_ABI = [
  'function SYNDIC_ROLE() view returns (bytes32)',
  'function COPROPRIETAIRE_ROLE() view returns (bytes32)',
  'function hasRole(bytes32 role, address account) view returns (bool)',
]

export async function detecterRole(walletProvider, address) {
  if (!walletProvider || !address) {
    throw new Error('Portefeuille non connecté.')
  }

  // Connexion en lecture au portefeuille
  const provider = new BrowserProvider(walletProvider)

  // Vérification du réseau
  const network = await provider.getNetwork()

  if (network.chainId !== 11155111n) {
    throw new Error(
      'Mauvais réseau. Veuillez sélectionner Ethereum Sepolia dans votre portefeuille.'
    )
  }

  // Initialisation du contrat
  const token = new Contract(
    TOKEN_ADDRESS,
    TOKEN_ABI,
    provider
  )

  // Récupération des identifiants des rôles Solidity
  const syndicRole = await token.SYNDIC_ROLE()
  const coproprietaireRole = await token.COPROPRIETAIRE_ROLE()

  // Vérification des rôles de l'adresse connectée
  const estSyndic = await token.hasRole(syndicRole, address)

  const estCoproprietaire = await token.hasRole(
    coproprietaireRole,
    address
  )

  if (estSyndic) return 'syndic'

  if (estCoproprietaire) return 'coproprietaire'

  return null
}
