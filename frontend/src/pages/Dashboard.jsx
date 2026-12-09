
import {
  Users,
  Coins,
  Vote,
  ChartNoAxesCombined,
  CheckCircle2,
} from 'lucide-react'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

import StatCard from '../components/StatCard'

const results = [
  { name: 'Pour', value: 400, color: '#16a34a' },
  { name: 'Contre', value: 350, color: '#dc2626' },
  { name: 'Abstention', value: 250, color: '#94a3b8' },
]

export default function Dashboard() {
  return (
    <div className="space-y-8">

      <div>
        <h1 className="text-3xl font-bold text-primary">
          Tableau de bord
        </h1>

        <p className="text-slate-500 mt-2">
          Pilotez votre assemblée générale en toute transparence.
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl p-4 text-sm">
        Mode démonstration — données simulées.
        La connexion blockchain sera intégrée prochainement.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

        <StatCard
          title="Copropriétaires"
          value="3"
          subtitle="Adresses enregistrées"
          icon={Users}
        />

        <StatCard
          title="Tantièmes émis"
          value="1 000"
          subtitle="Jetons CPT"
          icon={Coins}
          color="text-amber-600"
          background="bg-amber-50"
        />

        <StatCard
          title="Résolutions actives"
          value="1"
          subtitle="Vote en cours"
          icon={Vote}
          color="text-purple-600"
          background="bg-purple-50"
        />

        <StatCard
          title="Participation"
          value="100 %"
          subtitle="Tantièmes exprimés"
          icon={ChartNoAxesCombined}
          color="text-emerald-600"
          background="bg-emerald-50"
        />

      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        <section className="bg-white border border-slate-200 rounded-2xl p-6">

          <h2 className="text-lg font-semibold text-primary">
            Résultats des votes
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Résolution n°1 — Rénovation de la toiture
          </p>

          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={results}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={75}
                  outerRadius={110}
                  paddingAngle={3}
                >
                  {results.map((item) => (
                    <Cell
                      key={item.name}
                      fill={item.color}
                    />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-4">
            {results.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="text-sm text-slate-600">
                    {item.name}
                  </span>
                </div>

                <span className="font-semibold">
                  {item.value} CPT
                </span>
              </div>
            ))}
          </div>

        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6">

          <h2 className="text-lg font-semibold text-primary">
            Activités récentes
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Exemple de journal des événements blockchain
          </p>

          <div className="mt-6 divide-y divide-slate-100">

            {[
              'Vote Pour enregistré — 400 CPT',
              'Vote Contre enregistré — 350 CPT',
              'Vote Abstention enregistré — 250 CPT',
              'Résolution n°1 créée',
              'Distribution des tantièmes',
            ].map((activity) => (
              <div
                key={activity}
                className="flex items-center gap-4 py-5"
              >
                <div className="bg-emerald-50 p-2 rounded-full">
                  <CheckCircle2
                    size={20}
                    className="text-emerald-600"
                  />
                </div>

                <p className="text-sm font-medium">
                  {activity}
                </p>
              </div>
            ))}

          </div>

        </section>

      </div>

    </div>
  )
}
