
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'

export default function MainLayout({ role }) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role={role} />

      <main className="min-w-0 flex-1 p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  )
}
