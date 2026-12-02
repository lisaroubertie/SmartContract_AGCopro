
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom'

import MainLayout from './layouts/MainLayout'
import Dashboard from './pages/Dashboard'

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

        <Route element={<MainLayout />}>

          <Route index element={<Dashboard />} />

          <Route
            path="/coproprietaires"
            element={<Placeholder title="Copropriétaires" />}
          />

          <Route
            path="/resolutions"
            element={<Placeholder title="Résolutions" />}
          />

          <Route
            path="/resultats"
            element={<Placeholder title="Résultats" />}
          />

          <Route
            path="/historique"
            element={<Placeholder title="Historique" />}
          />

          <Route
            path="/parametres"
            element={<Placeholder title="Paramètres" />}
          />

        </Route>

      </Routes>

    </BrowserRouter>
  )
}
