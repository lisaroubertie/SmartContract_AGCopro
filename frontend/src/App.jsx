
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import MainLayout from './layouts/MainLayout'

import Connexion from './pages/Connexion'

import SyndicDashboard from './pages/syndic/SyndicDashboard'
import Coproprietaires from './pages/syndic/Coproprietaires'
import Assemblees from './pages/syndic/Assemblees'
import Resultats from './pages/syndic/Resultats'

import CoproprietaireDashboard from './pages/coproprietaire/CoproprietaireDashboard'
import MesVotes from './pages/coproprietaire/MesVotes'
import ResultatsCoproprietaire from './pages/coproprietaire/Resultats'
import Historique from './pages/coproprietaire/Historique'

function Placeholder({ title }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-8">
      <h1 className="text-2xl font-bold text-primary">
        {title}
      </h1>
      <p className="text-slate-500 mt-3">
        Cette fonctionnalité est en cours de développement.
      </p>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Connexion />} />

        {/* ESPACE SYNDIC */}
        <Route element={<MainLayout role="syndic" />}>
          <Route
            path="/syndic"
            element={<SyndicDashboard />}
          />
          <Route
            path="/syndic/coproprietaires"
            element={<Coproprietaires />}
          />
          <Route
            path="/syndic/assemblees"
            element={<Assemblees />}
          />
          <Route
            path="/syndic/resultats"
            element={<Resultats />}
          />
        </Route>

        {/* ESPACE COPROPRIÉTAIRE */}
        <Route element={<MainLayout role="coproprietaire" />}>
          <Route
            path="/coproprietaire"
            element={<CoproprietaireDashboard />}
          />
          <Route
            path="/coproprietaire/mes-votes"
            element={<MesVotes />}
          />
          <Route
            path="/coproprietaire/resultats"
            element={<ResultatsCoproprietaire />}
          />
          <Route
            path="/coproprietaire/historique"
            element={<Historique />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/syndic" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
