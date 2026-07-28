import { useEffect, useState } from 'react'
import api from '../api/client'

// Configuration stylistique moderne et futuriste pour chaque type d'alerte
const SEVERITY_STYLES = {
  critical: {
    border: 'border-l-red-500/80 border-white/[0.04]',
    badge: 'bg-red-500/10 text-red-400 border-red-500/20',
    glow: 'shadow-[inset_4px_0_12px_-4px_rgba(239,68,68,0.15)]',
    icon: '🚨'
  },
  warning: {
    border: 'border-l-amber-500/80 border-white/[0.04]',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    glow: 'shadow-[inset_4px_0_12px_-4px_rgba(245,158,11,0.15)]',
    icon: '⚠️'
  },
  info: {
    border: 'border-l-blue-500/80 border-white/[0.04]',
    badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    glow: 'shadow-[inset_4px_0_12px_-4px_rgba(59,130,246,0.15)]',
    icon: 'ℹ️'
  },
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([])

  const load = () => api.get('/api/notifications').then((res) => setNotifications(res.data))

  useEffect(() => {
    load()
    const refreshId = window.setInterval(load, 30000)
    const refreshOnFocus = () => load()
    window.addEventListener('focus', refreshOnFocus)
    return () => {
      window.clearInterval(refreshId)
      window.removeEventListener('focus', refreshOnFocus)
    }
  }, [])

  const markAsRead = async (id) => {
    await api.patch(`/api/notifications/${id}/read`)
    load()
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
          <span className="text-emerald-500">🔔</span> Notifications & Alertes
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Suivi des anomalies de parcelles, prédictions IA et seuils critiques d'irrigation.
        </p>
      </div>

      {/* Main List Area */}
      {notifications.length === 0 ? (
        <div className="border border-dashed border-white/[0.06] rounded-2xl p-12 flex flex-col items-center justify-center text-center text-gray-500 min-h-[250px]">
          <span className="text-3xl mb-3">✉️</span>
          <p className="text-sm font-medium">Votre boîte de réception est vide.</p>
          <p className="text-xs text-gray-600 mt-1">Aucune nouvelle notification ou alerte pour le moment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const style = SEVERITY_STYLES[n.severity] || SEVERITY_STYLES.info
            
            return (
              <div 
                key={n.id} 
                className={`border-l-4 bg-white/[0.01] backdrop-blur-md rounded-xl p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ${style.border} ${style.glow} ${
                  n.is_read ? 'opacity-35 hover:opacity-60 border-l-gray-600' : 'hover:bg-white/[0.02]'
                }`}
              >
                {/* Notification Content */}
                <div className="flex items-start gap-3.5">
                  <span className="text-lg mt-0.5 select-none">{style.icon}</span>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${
                        n.is_read ? 'bg-gray-500/10 text-gray-400 border-gray-500/20' : style.badge
                      }`}>
                        {n.type}
                      </span>
                      {!n.is_read && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                      )}
                    </div>
                    <p className={`text-sm leading-relaxed ${n.is_read ? 'text-gray-400' : 'text-gray-200 font-medium'}`}>
                      {n.message}
                    </p>
                    <p className="text-[11px] text-gray-500 tracking-wide">
                      {new Date(n.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>

                {/* Mark as Read Action */}
                {!n.is_read && (
                  <button 
                    onClick={() => markAsRead(n.id)} 
                    className="sm:self-center shrink-0 self-end text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/10 hover:border-emerald-500/20 px-3 py-1.5 rounded-lg cursor-pointer transition-all active:scale-[0.97]"
                  >
                    Marquer comme lu
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
