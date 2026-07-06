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

  if (loading) return <p>Chargement du tableau de bord...</p>

  const activeAlerts = notifications.filter((n) => !n.is_read)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tableau de bord</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard label="Parcelles enregistrees" value={parcels.length} icon="🗺️" />
        <StatCard label="Alertes actives" value={activeAlerts.length} icon="🔔" />
        <StatCard label="Surface totale (ha)" value={parcels.reduce((s, p) => s + p.surface_ha, 0).toFixed(1)} icon="🌾" />
        <StatCard label="Cultures suivies" value={new Set(parcels.map((p) => p.crop_type)).size} icon="🌱" />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-semibold mb-4">Dernieres alertes</h2>
        {activeAlerts.length === 0 ? (
          <p className="text-gray-500 text-sm">Aucune alerte active. Tout va bien 🌿</p>
        ) : (
          <ul className="space-y-2">
            {activeAlerts.slice(0, 5).map((n) => (
              <li key={n.id} className="text-sm border-l-4 border-orange-400 pl-3 py-1">
                {n.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-semibold mb-4">Mes parcelles</h2>
        {parcels.length === 0 ? (
          <p className="text-gray-500 text-sm">Aucune parcelle enregistree pour le moment.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {parcels.map((p) => (
              <div key={p.id} className="border rounded-lg p-4 dark:border-gray-700">
                <p className="font-medium">{p.name}</p>
                <p className="text-sm text-gray-500">{p.crop_type} · {p.surface_ha} ha</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, icon }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm">
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
    </div>
  )
}
