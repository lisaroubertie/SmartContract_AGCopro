
import { createAppKit } from '@reown/appkit/react'
import { EthersAdapter } from '@reown/appkit-adapter-ethers'
import { sepolia } from '@reown/appkit/networks'

const projectId = import.meta.env.VITE_PROJECT_ID

if (!projectId) {
  throw new Error(
    'VITE_PROJECT_ID manquant. Vérifie ton fichier .env.'
  )
}

const metadata = {
  name: 'CoproVote',
  description: 'Plateforme de gestion et de vote en copropriété',
  url: window.location.origin,
  icons: [],
}

createAppKit({
  adapters: [new EthersAdapter()],
  networks: [sepolia],
  defaultNetwork: sepolia,
  projectId,
  metadata,
  features: {
    analytics: false,
    email: false,
    socials: [],
  },
})
