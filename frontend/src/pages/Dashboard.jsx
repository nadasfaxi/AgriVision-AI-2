import { useEffect, useState } from 'react'
import api from '../api/client'

export default function Dashboard() {
  const [parcels, setParcels] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/parcels'),
      api.get('/api/notifications'),
    ])
      .then(([p, n]) => {
        setParcels(p.data)
        setNotifications(n.data)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a120b] text-gray-400 font-medium">
        <div className="flex items-center gap-3">
          <svg className="animate-spin h-5 w-5 text-green-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Synchronisation avec la constellation satellite...
        </div>
      </div>
    )
  }

  const activeAlerts = notifications.filter((n) => !n.is_read)

  return (
    <div className="min-h-screen bg-[#0a120b] text-white p-6 lg:p-10 space-y-8 relative overflow-hidden antialiased">
      
      {/* Éléments de Design Lumineux (Arrière-plan) */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-green-500/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-[150px] pointer-events-none" />

      {/* En-tête de page */}
      <div className="relative z-10 space-y-1">
        <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
          Tableau de bord général
        </h1>
        <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">
          Analyse prédictive & surveillance des parcelles
        </p>
      </div>

      {/* Grille de Cartes Statistiques */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard 
          label="Parcelles enregistrées" 
          value={parcels.length} 
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-green-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.446 1.972-4.732a2.25 2.25 0 0 0-.547-2.856l-3.409-2.522a2.25 2.25 0 0 0-2.666 0L6.447 9.751a2.25 2.25 0 0 0-.547 2.856l1.972 4.732a2.25 2.25 0 0 0 2.07 1.411h5.053a2.25 2.25 0 0 0 2.07-1.411Z" />
            </svg>
          } 
        />
        <StatCard 
          label="Alertes actives" 
          value={activeAlerts.length} 
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-amber-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0M3.124 7.5A8.969 8.969 0 0 1 5.292 3m13.416 0a8.969 8.969 0 0 1 2.168 4.5" />
            </svg>
          } 
          isAlert={activeAlerts.length > 0}
        />
        <StatCard 
          label="Surface totale (ha)" 
          value={parcels.reduce((s, p) => s + p.surface_ha, 0).toFixed(1)} 
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-teal-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v16.5h16.5M16.5 7.5 12 12l-2.25-2.25L5.25 14.25" />
            </svg>
          } 
        />
        <StatCard 
          label="Cultures suivies" 
          value={new Set(parcels.map((p) => p.crop_type)).size} 
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-emerald-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9s2.015-9 4.5-9m0 0c1.38 0 2.5 1.12 2.5 2.5V5.5" />
            </svg>
          } 
        />
      </div>

      {/* Sections Principales */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Panneau des Dernières Alertes */}
        <div className="backdrop-blur-2xl bg-white/[0.02] border border-white/[0.06] rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
            <h2 className="font-bold tracking-tight text-lg text-gray-200">Dernières alertes</h2>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-gray-400">
              Temps réel
            </span>
          </div>
          
          {activeAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center space-y-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-green-500/40">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              <p className="text-gray-500 text-sm">Aucune anomalie détectée sur vos cultures.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {activeAlerts.slice(0, 5).map((n) => (
                <li key={n.id} className="group relative flex items-start gap-3 bg-amber-500/[0.02] hover:bg-amber-500/[0.05] border border-amber-500/10 hover:border-amber-500/20 px-4 py-3.5 rounded-2xl transition-all duration-200">
                  <span className="flex-shrink-0 w-2 h-2 rounded-full bg-amber-500 mt-1.5 shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                  <p className="text-sm text-gray-300 group-hover:text-white transition-colors duration-150">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Panneau de Grille des Parcelles */}
        <div className="lg:col-span-2 backdrop-blur-2xl bg-white/[0.02] border border-white/[0.06] rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
            <h2 className="font-bold tracking-tight text-lg text-gray-200">Mes parcelles surveillées</h2>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400">
              Actif
            </span>
          </div>

          {parcels.length === 0 ? (
            <p className="text-gray-500 text-sm py-8 text-center">Aucune parcelle géolocalisée pour le moment.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {parcels.map((p) => (
                <div 
                  key={p.id} 
                  className="group border border-white/[0.05] bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/[0.12] rounded-2xl p-5 transition-all duration-300 shadow-md"
                >
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-semibold text-white tracking-wide group-hover:text-green-400 transition-colors duration-200">{p.name}</p>
                    <span className="text-[10px] font-bold tracking-wider uppercase bg-white/[0.05] text-gray-400 px-2 py-0.5 rounded border border-white/[0.05]">
                      Sat-2
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 font-medium">
                    {p.crop_type} <span className="text-gray-600 mx-1.5">•</span> <span className="text-gray-300 font-semibold">{p.surface_ha} ha</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

/* Composant Interne StatCard avec Glassmorphism */
function StatCard({ label, value, icon, isAlert = false }) {
  return (
    <div className={`backdrop-blur-2xl bg-white/[0.02] border rounded-3xl p-6 shadow-xl transition-all duration-300 hover:scale-[1.02] ${
      isAlert 
        ? 'border-amber-500/20 shadow-[0_0_30px_0_rgba(245,158,11,0.05)]' 
        : 'border-white/[0.06] hover:border-white/[0.15]'
    }`}>
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <p className="text-3xl font-black tracking-tight text-white">{value}</p>
          <p className="text-xs font-semibold text-gray-400 tracking-wide uppercase pt-1">{label}</p>
        </div>
        <div className={`p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] ${isAlert && 'bg-amber-500/5 border-amber-500/10'}`}>
          {icon}
        </div>
      </div>
    </div>
  )
}