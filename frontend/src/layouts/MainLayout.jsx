
import { Outlet } from 'react-router-dom'

import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'

export default function MainLayout() {
  return (
    <div className="flex min-h-screen bg-background">

      <Sidebar />

      <div className="flex-1 min-w-0">

        <Navbar />

        <main className="p-8">
          <Outlet />
        </main>

      </div>

    </div>
  )
}
