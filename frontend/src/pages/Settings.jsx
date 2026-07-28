import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Settings() {
  const { user } = useAuth()
  const [language, setLanguage] = useState(user?.language || 'fr')
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('agrivision-theme') !== 'light')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    document.documentElement.classList.toggle('light', !darkMode)
    localStorage.setItem('agrivision-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  return (
    <div className="space-y-6 max-w-xl mx-auto p-4">
      
      {/* Top Banner Header */}
      <div className="bg-white/[0.01] border border-white/[0.04] p-5 rounded-2xl backdrop-blur-xl">
        <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
          <span>⚙️</span> Configuration Système
        </h1>
        <p className="text-xs text-gray-400 mt-0.5">Gestion du profil opérateur et des préférences de la console.</p>
      </div>

      {/* Main Settings Panel */}
      <div className="bg-white/[0.01] border border-white/[0.06] rounded-2xl p-6 backdrop-blur-xl space-y-6 shadow-xl">
        
        {/* User Identity Section */}
        <div>
          <h2 className="text-[11px] font-black uppercase tracking-widest text-emerald-500 mb-3">Identité de l'opérateur</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#0d190e]/40 border border-white/[0.04] p-4 rounded-xl">
            <div className="space-y-1">
              <p className="text-[10px] uppercase font-bold tracking-wide text-gray-500">Nom complet</p>
              <p className="font-bold text-white tracking-tight">{user?.name || 'Utilisateur AgriVision'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] uppercase font-bold tracking-wide text-gray-500">Adresse e-mail</p>
              <p className="font-mono text-xs text-gray-300 break-all">{user?.email || 'admin@agrivision.ai'}</p>
            </div>
          </div>
        </div>

        <hr className="border-white/[0.04]" />

        {/* Interface Preferences */}
        <div className="space-y-4">
          <h2 className="text-[11px] font-black uppercase tracking-widest text-emerald-500">Préférences de la console</h2>
          
          {/* Theme Display Toggle */}
          <div className="flex items-center justify-between py-2">
            <div className="space-y-0.5">
              <span className="text-sm font-bold text-gray-200 block">Thème de l'interface</span>
              <span className="text-xs text-gray-500 block">Choisissez l'affichage le plus confortable pour votre environnement de travail.</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 bg-emerald-500/5">
                {darkMode ? 'Sombre actif' : 'Clair actif'}
              </span>
              <button
                type="button"
                onClick={() => setDarkMode((current) => !current)}
                aria-pressed={darkMode}
                aria-label={darkMode ? 'Activer le thème clair' : 'Activer le thème sombre'}
                className={`flex h-6 w-12 items-center rounded-full border px-1 transition-colors ${darkMode ? 'border-emerald-500/30 bg-emerald-500/20' : 'border-sky-400/30 bg-sky-400/20'}`}
              >
                <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${darkMode ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>

          {/* Language Selection input */}
          <div className="flex items-center justify-between py-2 border-t border-white/[0.04] pt-4">
            <div className="space-y-0.5">
              <span className="text-sm font-bold text-gray-200 block">Langue du système</span>
              <span className="text-xs text-gray-500 block">Traduction des rapports d'inférence IA.</span>
            </div>
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)} 
              className="bg-[#0d190e] border border-white/[0.08] focus:border-green-500/50 rounded-xl px-4 py-2 text-xs font-bold text-white outline-none transition-colors cursor-pointer"
            >
              <option value="fr" className="bg-[#0a120b]">🇫🇷 Français</option>
              <option value="ar" className="bg-[#0a120b]">🇹🇳 Arabe (العربية)</option>
              <option value="en" className="bg-[#0a120b]">🇬🇧 Anglais</option>
            </select>
          </div>

        </div>

      </div>
    </div>
  )
}
