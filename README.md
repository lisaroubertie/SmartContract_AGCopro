# Projet Blockchain A3MSI – Smart Contract d'Assemblée Générale de Copropriété

Date : 14/12/2026
Etudiantes : ABENDJOCK Kelly, NASS Aurélie, ROUBERTIE Lisa

## Présentation

Ce projet consistait à développer une application permettant de gérer des assemblées générales de copropriété grâce à la blockchain. L'objectif était de faciliter la gestion des copropriétaires, des tantièmes et des votes.

## Technologies utilisées

- Solidity et OpenZeppelin pour les smart contracts
- Ethereum Sepolia pour le réseau blockchain
- React et Vite pour le frontend
- Ethers.js pour communiquer avec les contrats
- Reown AppKit pour connecter les portefeuilles
- Trust Wallet pour les interactions avec l'application

## Fonctionnalités

- Ajouter des copropriétaires et leur attribuer des tantièmes
- Consulter les copropriétaires enregistrés
- Transférer des tantièmes et supprimer les utilisateurs sans tantièmes
- Créer des résolutions
- Voter Pour, Contre ou Abstention
- Deux modes de vote différents : article 24 (majorité simple) ou 25 (majorité absolue)
- Consulter les résultats des votes
- Clôturer une résolution et restituer les tantièmes

## Smart contracts

Nous avons séparé les responsabilités grâce à deux contrats :

- `CoproprieteToken.sol` : gère les copropriétaires, les tantièmes et les autorisations sous la forme d'un token ERC-20 (1 token = 1 tantième).
- `AssembleeGenerale.sol` : gère les résolutions et les votes.

Les contrats sont déployés sur Ethereum Sepolia (chainId 11155111, contrat CoproprieteToken 0x0f25D873518a9b64c9b15eA07135a21e0623049A, bloc 12302819). 
AssembleeGenerale dépend directement de CoproprieteToken : lors de son déploiement, il faut y entrer l'adresse du contrat CoproprieteToken puis lier le premier au second de la même manière.


## Interface

Notre interface est développé avec React en local. 

Nous avons créé un portail de connexion proposant de se connecter avec TrustWallet, puis l'utilisateur est automatiquement redirigé vers son interface selon son rôle (syndic ou copropriétaires).

Le syndic peut ajouter des copropriétaires, transférer des tantièmes, ouvrir des résolutions, les clôturer et consulter les résultats. Les copropriétaires, eux, peuvent voter (approbation nécessaire) et consulter leur résultats.

## Prérequis

- Node.js et npm
- Un portefeuille Ethereum Sepolia
- Des ETH de test Sepolia pour les transactions (disponible gratuitement à l'adresse suivante : https://cloud.google.com/application/web3/faucet/ethereum/sepolia)


## Installation et lancement

Installer les dépendances :

```bash
npm install
```

Créer un fichier `.env` à la racine du frontend :

```env
VITE_PROJECT_ID=VOTRE_PROJECT_ID_REOWN // utilisé pour connecter les wallets
VITE_SEPOLIA_RPC_URL=VOTRE_URL_RPC // nécessaire pour les archives d'ajout de copropriétaires (endpoint BlockReq pour nous)
```

Lancer l'application (à la racine du frontend aussi) :

```bash
npm run dev
```


## Démonstration

Le parcours principal prévu de notre démonstration est le suivant :
- Connecter un portefeuille syndic sur Ethereum Sepolia via TrustWallet
- Enregistrer des copropriétaires et leur attribuer des tantièmes
- Vérifier leur présence dans la liste des copropriétaires
- Créer une nouvelle résolution avec le portefeuille du syndic
- Connecter un portefeuille copropriétaire
- Participer au vote
- Vérifier la prise en compte du vote et le transfert temporaire des tantièmes
- Consulter les résultats
- Clôturer la résolution
- Vérifier la restitution des tantièmes
