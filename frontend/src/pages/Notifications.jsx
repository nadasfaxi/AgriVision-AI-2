import { useEffect, useState } from 'react'
import api from '../api/client'

const SEVERITY_STYLES = {
  critical: 'border-red-500 bg-red-50 text-red-700',
  warning: 'border-orange-400 bg-orange-50 text-orange-700',
  info: 'border-blue-400 bg-blue-50 text-blue-700',
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([])

  const load = () => api.get('/api/notifications').then((res) => setNotifications(res.data))

  useEffect(() => { load() }, [])

  const markAsRead = async (id) => {
    await api.patch(`/api/notifications/${id}/read`)
    load()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Notifications & Alertes</h1>

      {notifications.length === 0 ? (
        <p className="text-gray-500 text-sm">Aucune notification pour le moment.</p>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n.id} className={`border-l-4 rounded-lg p-4 flex justify-between items-center ${SEVERITY_STYLES[n.severity] || SEVERITY_STYLES.info} ${n.is_read ? 'opacity-50' : ''}`}>
              <div>
                <p className="text-xs uppercase font-semibold">{n.type}</p>
                <p className="text-sm">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString('fr-FR')}</p>
              </div>
              {!n.is_read && (
                <button onClick={() => markAsRead(n.id)} className="text-xs font-medium underline">
                  Marquer comme lu
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
