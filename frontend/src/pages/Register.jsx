import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await register(name, email, password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur lors de l'inscription")
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#0a120b] dark:bg-[#070d08] px-4 overflow-hidden antialiased">
      
      {/* Éléments de Design "Waouh" : Blobs lumineux d'arrière-plan */}
      <div className="absolute top-1/4 right-1/4 w-72 h-72 bg-emerald-500/20 rounded-full blur-[100px] animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-green-500/20 rounded-full blur-[120px] animate-pulse pointer-events-none" style={{ animationDuration: '6s' }} />

      {/* Grille géométrique subtile en fond */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        
        {/* Card Neo-Glassmorphism Premium */}
        <form
          onSubmit={handleSubmit}
          className="backdrop-blur-2xl bg-white/[0.03] border border-white/[0.08] shadow-[0_0_50px_0_rgba(16,185,129,0.1)] rounded-[2.5rem] p-10 space-y-6 transition-all duration-500 hover:border-white/[0.15]"
        >
          
          {/* Logo & Titre */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-green-500/20 to-emerald-500/10 border border-green-500/30 shadow-[0_0_20px_0_rgba(34,197,94,0.2)] mb-2">
              <span className="text-3xl animate-bounce" style={{ animationDuration: '3s' }}>🌱</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white">
              AgriVision <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(52,211,153,0.3)]">AI</span>
            </h1>
            <p className="text-xs font-medium text-gray-400 tracking-wide uppercase">
              Rejoindre le Hub Intelligent
            </p>
          </div>

          {/* Message d'erreur stylisé */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs py-3 px-4 rounded-xl text-center font-medium shadow-[0_0_15px_rgba(239,68,68,0.1)]">
              💥 {error}
            </div>
          )}

          {/* Formulaire Inputs avec Icônes */}
          <div className="space-y-4">
            
            {/* Input Nom */}
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 group-focus-within:text-green-400 transition-colors duration-200">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7 0 3.75 3.75 0 0 1 7 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Nom complet"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full pl-12 pr-4 py-4 rounded-2xl border border-white/[0.05] bg-white/[0.02] text-white placeholder-gray-500 focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 hover:bg-white/[0.04] transition-all duration-200 font-medium"
              />
            </div>

            {/* Input Email */}
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 group-focus-within:text-green-400 transition-colors duration-200">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25H4.5A2.25 2.25 0 0 1 2.25 17.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5H4.5A2.25 2.25 0 0 0 2.25 6.75m19.5 0-8.25 5.25a1.5 1.5 0 0 1-1.65 0L2.25 6.75" />
                </svg>
              </span>
              <input
                type="email"
                placeholder="Adresse email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-12 pr-4 py-4 rounded-2xl border border-white/[0.05] bg-white/[0.02] text-white placeholder-gray-500 focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 hover:bg-white/[0.04] transition-all duration-200 font-medium"
              />
            </div>

            {/* Input Mot de passe */}
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 group-focus-within:text-green-400 transition-colors duration-200">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                </svg>
              </span>
              <input
                type="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full pl-12 pr-4 py-4 rounded-2xl border border-white/[0.05] bg-white/[0.02] text-white placeholder-gray-500 focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 hover:bg-white/[0.04] transition-all duration-200 font-medium"
              />
            </div>
          </div>

          {/* Bouton Cyber Glow */}
          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 text-white font-bold tracking-wide shadow-[0_0_30px_0_rgba(34,197,94,0.3)] hover:shadow-[0_0_40px_0_rgba(34,197,94,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 cursor-pointer ease-out"
          >
            Créer mon compte
          </button>

          {/* Lien vers Login */}
          <p className="text-xs text-center font-medium text-gray-400 tracking-wide pt-2">
            Déjà inscrit ?{' '}
            <Link
              to="/login"
              className="text-green-400 font-bold hover:text-green-300 underline underline-offset-4 decoration-green-400/30 hover:decoration-green-400 transition-all duration-200"
            >
              Se connecter
            </Link>
          </p>

        </form>
      </div>
    </div>
  )
}