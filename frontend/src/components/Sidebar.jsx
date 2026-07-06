import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/', label: 'Tableau de bord', icon: '📊' },
  { to: '/parcelles', label: 'Mes parcelles', icon: '🗺️' },
  { to: '/irrigation', label: 'Irrigation', icon: '💧' },
  { to: '/predictions', label: 'Predictions IA', icon: '🤖' },
  { to: '/notifications', label: 'Notifications', icon: '🔔' },
  { to: '/parametres', label: 'Parametres', icon: '⚙️' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-xl font-bold text-primary-600">🌱 AgriVision AI</h1>
        {user && <p className="text-sm text-gray-500 mt-1">{user.name}</p>}
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-500 text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`
            }
          >
            <span>{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={logout}
          className="w-full text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg py-2"
        >
          Deconnexion
        </button>
      </div>
    </aside>
  )
}
