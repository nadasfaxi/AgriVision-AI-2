import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Configuration des liens avec des icônes SVG professionnelles et minimalistes
const links = [
  { 
    to: '/', 
    label: 'Tableau de bord', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z" />
      </svg>
    )
  },
  { 
    to: '/parcelles', 
    label: 'Mes parcelles', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.446 1.972-4.732a2.25 2.25 0 0 0-.547-2.856l-3.409-2.522a2.25 2.25 0 0 0-2.666 0L6.447 9.751a2.25 2.25 0 0 0-.547 2.856l1.972 4.732a2.25 2.25 0 0 0 2.07 1.411h5.053a2.25 2.25 0 0 0 2.07-1.411Z" />
      </svg>
    )
  },
  { 
    to: '/irrigation', 
    label: 'Irrigation', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
      </svg>
    )
  },
  { 
    to: '/predictions', 
    label: 'Prédictions IA', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 21l8.904-4.452a3 3 0 1 1 5.347-2.673M11.996 14a3.001 3.001 0 1 1 5.992 0M3.247 10.051a3 3 0 1 0 5.347 2.673L7.69 18l1.047-5.274" />
      </svg>
    )
  },
  { 
    to: '/notifications', 
    label: 'Notifications', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
      </svg>
    )
  },
  { 
    to: '/parametres', 
    label: 'Paramètres', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.767c-.3.23-.452.617-.432.998.003.074.003.147.003.22c0 .072 0 .146-.003.22-.02.381.132.768.432.998l1.003.767a1.125 1.125 0 0 1 .26 1.43l-1.296 2.247a1.125 1.125 0 0 1-1.37.49l-1.216-.456c-.356-.133-.751-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.767c.304-.23.456-.618.434-1-.003-.073-.004-.146-.004-.218 0-.073.001-.146.004-.219.022-.382-.13-.77-.434-1l-1.004-.767a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.49l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      </svg>
    )
  },
]

export default function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <aside className="fixed inset-x-0 bottom-0 z-30 flex h-[72px] w-full flex-col border-t border-white/[0.08] bg-[#08120f]/95 text-white shadow-[0_-12px_32px_rgba(2,12,10,0.24)] backdrop-blur-2xl select-none lg:sticky lg:inset-auto lg:top-0 lg:z-20 lg:h-screen lg:w-72 lg:border-r lg:border-t-0 lg:shadow-none">
      
      {/* Brand Header */}
      <div className="hidden border-b border-white/[0.06] p-6 lg:flex lg:flex-col lg:gap-1.5">
        <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
          <span className="text-xl text-green-500">🌱</span> AgriVision <span className="bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">AI</span>
        </h1>
        {user && (
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.7)]" />
            <p className="text-xs font-semibold text-gray-400 truncate tracking-wide">{user.name}</p>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-1 items-center gap-1 overflow-x-auto px-2 py-2 lg:block lg:space-y-1.5 lg:overflow-y-auto lg:p-4">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `group flex min-w-[74px] flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[10px] font-semibold tracking-wide transition-all duration-200 lg:min-w-0 lg:flex-row lg:justify-start lg:gap-3.5 lg:px-4 lg:py-3 lg:text-sm ${
                isActive
                  ? 'bg-gradient-to-r from-green-500/15 to-emerald-500/5 border-green-500/30 text-green-400 shadow-[0_0_20px_0_rgba(34,197,94,0.05)]'
                  : 'border-transparent text-gray-400 hover:text-white hover:bg-white/[0.02] hover:border-white/[0.04]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`transition-colors duration-200 ${
                  isActive ? 'text-green-400' : 'text-gray-500 group-hover:text-gray-300'
                }`}>
                  {link.icon}
                </span>
                <span className="max-w-full truncate lg:max-w-none">{link.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer / Déconnexion */}
      <div className="hidden border-t border-white/[0.06] p-4 lg:block">
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 text-sm font-bold text-red-400 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/20 rounded-xl py-3 cursor-pointer transition-all duration-200 ease-out active:scale-[0.98]"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
          </svg>
          Déconnexion
        </button>
      </div>
    </aside>
  )
}
