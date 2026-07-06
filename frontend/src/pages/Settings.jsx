import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Settings() {
  const { user } = useAuth()
  const [darkMode, setDarkMode] = useState(document.documentElement.classList.contains('dark'))
  const [language, setLanguage] = useState(user?.language || 'fr')

  const toggleDarkMode = () => {
    document.documentElement.classList.toggle('dark')
    setDarkMode(!darkMode)
  }

  return (
    <div className="space-y-6 max-w-lg">
      <h1 className="text-2xl font-bold">Parametres</h1>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm space-y-4">
        <div>
          <p className="text-sm text-gray-500">Nom</p>
          <p className="font-medium">{user?.name}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Email</p>
          <p className="font-medium">{user?.email}</p>
        </div>

        <div className="flex items-center justify-between pt-4 border-t dark:border-gray-700">
          <span className="text-sm font-medium">Mode sombre</span>
          <button
            onClick={toggleDarkMode}
            className={`w-12 h-6 rounded-full transition-colors ${darkMode ? 'bg-primary-500' : 'bg-gray-300'}`}
          >
            <span className={`block w-5 h-5 bg-white rounded-full transition-transform ${darkMode ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Langue</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="border rounded-lg px-3 py-1.5 dark:bg-gray-700">
            <option value="fr">Francais</option>
            <option value="ar">Arabe</option>
            <option value="en">Anglais</option>
          </select>
        </div>
      </div>
    </div>
  )
}
