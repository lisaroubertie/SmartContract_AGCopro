// pour ne pas recharger à chaque fois les résolutions dans résultats et historique

import { getAssembleeContract } from './assemblee'

export async function chargerResolutions(walletProvider) {
  const assemblee = await getAssembleeContract(walletProvider)
  const nombre = await assemblee.nombreResolutions()

  const resolutions = []

  for (let id = 1n; id <= nombre; id++) {
    const [resultat, etat, votants, tantiemesExprimes] = await Promise.all([
      assemblee.consulterResultat(id),
      assemblee.consulterEtat(id),
      assemblee.nombreVotants(id),
      assemblee.totalTantiemesExprimes(id),
    ])

    resolutions.push({
      id: Number(id),
      sujet: resultat.sujet,
      pour: resultat.pour,
      contre: resultat.contre,
      abstention: resultat.abstention,
      majorite: Number(resultat.majorite),
      totalVoix: resultat.totalVoix,
      cloturee: resultat.cloturee,
      approuvee: resultat.approuvee,
      etat: Number(etat),
      votants: Number(votants),
      tantiemesExprimes,
    })
  }

  return resolutions.reverse()
}
