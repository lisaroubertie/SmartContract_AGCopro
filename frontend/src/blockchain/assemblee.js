
import { BrowserProvider, Contract } from 'ethers'

export const ASSEMBLEE_ADDRESS =
  '0x55FB0E90FAFCcc01B4d099A14D7c15924d2d989f'

export const ASSEMBLEE_ABI = [
  // Lectures générales
  'function nombreResolutions() view returns (uint256)',
  'function resolutionActive() view returns (uint256)',

  // Consultation des résolutions
  'function consulterResultat(uint256 id) view returns (string sujet, uint256 pour, uint256 contre, uint256 abstention, uint8 majorite, uint256 totalVoix, bool cloturee, bool approuvee)',
  'function consulterEtat(uint256 id) view returns (uint8)',
  'function nombreVotants(uint256 id) view returns (uint256)',
  'function totalTantiemesExprimes(uint256 id) view returns (uint256)',
  'function remboursementTermine(uint256 id) view returns (bool)',

  // Actions
  'function creerResolution(string sujet, uint8 majorite)',
  'function cloturerResolution(uint256 id)',
  'function recupererJetons(uint256 id)',
  'function rembourserLot(uint256 id, uint256 tailleLot)',
  'function aVote(uint256 id, address) view returns (bool)',
  'function voter(uint256 id, uint8 choix)',
  
  // Événements
  'event ResolutionCreee(uint256 indexed id, string sujet)',
  'event VoteEnregistre(uint256 indexed id, address indexed coproprietaire, uint8 choix, uint256 tantiemes)',
  'event ResolutionCloturee(uint256 indexed id, bool approuvee, uint256 pour, uint256 contre, uint256 abstention)',
  'event JetonsRestitues(uint256 indexed id, address indexed coproprietaire, uint256 montant)',
]

export async function getAssembleeContract(
  walletProvider,
  withSigner = false
) {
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
    return new Contract(ASSEMBLEE_ADDRESS, ASSEMBLEE_ABI, signer)
  }

  return new Contract(ASSEMBLEE_ADDRESS, ASSEMBLEE_ABI, provider)
}
