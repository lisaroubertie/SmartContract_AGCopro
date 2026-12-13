
import { BrowserProvider, JsonRpcProvider, Contract } from 'ethers'

export const TOKEN_ADDRESS =
  '0x0f25D873518a9b64c9b15eA07135a21e0623049A'

export const TOKEN_ABI = [
  // Lectures
  'function whitelist(address) view returns (bool)',
  'function tantiemes(address) view returns (uint256)',
  'function nomsCoproprietaires(address) view returns (string)',
  'function nombreCoproprietaires() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function totalSupply() view returns (uint256)',

  // Écritures
  'function ajouterCoproprietaire(address coproprietaire, string nom, uint256 nombreTantiemes)',
  'function transfererTantiemes(address ancienCoproprietaire, address nouveauCoproprietaire, uint256 montant, string nouveauNom)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',

  // Événements
  'event CoproprietaireAjoute(address indexed coproprietaire, uint256 nombreTantiemes)',
  'event TantiemesTransferes(address indexed ancienCoproprietaire, address indexed nouveauCoproprietaire, uint256 montant)',
  'event CoproprietaireSupprime(address indexed coproprietaire)',
]

// Fournisseur public utilisé uniquement pour les lectures
const readProvider = new JsonRpcProvider(
  import.meta.env.VITE_SEPOLIA_RPC_URL
  //'https://ethereum-sepolia-rpc.blockreq.com/v1/rpc/public'
  //'https://ethereum-sepolia-rpc.publicnode.com'
  //'https://sepolia.gateway.tenderly.co'
  //'https://eth-sepolia.api.onfinality.io/public'
)


// Contrat utilisé pour récupérer les données blockchain
export function getTokenReadContract() {
  return new Contract(TOKEN_ADDRESS, TOKEN_ABI, readProvider)
}

// Contrat utilisé avec le portefeuille connecté
export async function getTokenContract(walletProvider, withSigner = false) {
  if (!walletProvider) {
    throw new Error('Aucun portefeuille connecté.')
  }

  const provider = new BrowserProvider(walletProvider)
  const network = await provider.getNetwork()

  if (network.chainId !== 11155111n) {
    throw new Error(
      'Veuillez sélectionner le réseau Ethereum Sepolia dans votre portefeuille.'
    )
  }

  if (withSigner) {
    const signer = await provider.getSigner()
    return new Contract(TOKEN_ADDRESS, TOKEN_ABI, signer)
  }

  return new Contract(TOKEN_ADDRESS, TOKEN_ABI, provider)
}
