import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Line as LineChart } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend,
} from 'chart.js'
import api from '../api/client'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

export default function ParcelDetail() {
  const { id } = useParams()
  const [parcel, setParcel] = useState(null)
  const [history, setHistory] = useState([])
  const [interpretation, setInterpretation] = useState(null)

  const load = async () => {
    const [p, h] = await Promise.all([
      api.get(`/api/parcels/${id}`),
      api.get(`/api/ndvi/parcels/${id}/history`),
    ])
    setParcel(p.data)
    setHistory(h.data.reverse())
    try {
      const interp = await api.get(`/api/ndvi/parcels/${id}/interpretation`)
      setInterpretation(interp.data)
    } catch { /* pas encore de donnee NDVI */ }
  }

  useEffect(() => { load() }, [id])

  const refreshNdvi = async () => {
    await api.post(`/api/ndvi/parcels/${id}/refresh`)
    load()
  }

  if (!parcel) return <p>Chargement...</p>

  const chartData = {
    labels: history.map((h) => new Date(h.recorded_at).toLocaleDateString('fr-FR')),
    datasets: [
      {
        label: 'NDVI',
        data: history.map((h) => h.ndvi_value),
        borderColor: '#4a8f3c',
        backgroundColor: 'rgba(74,143,60,0.15)',
        tension: 0.3,
        fill: true,
      },
    ],
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">{parcel.name}</h1>
          <p className="text-gray-500 text-sm">{parcel.crop_type} · {parcel.surface_ha} ha</p>
        </div>
        <button onClick={refreshNdvi} className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
          Actualiser le NDVI (Sentinel-2)
        </button>
      </div>

      {interpretation && (
        <div className={`p-4 rounded-xl text-sm ${
          interpretation.alert === 'critical' ? 'bg-red-50 text-red-700' :
          interpretation.alert === 'warning' ? 'bg-orange-50 text-orange-700' :
          'bg-green-50 text-green-700'
        }`}>
          <strong>NDVI actuel : {interpretation.ndvi_value}</strong> — {interpretation.label}. {interpretation.action}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-semibold mb-4">Evolution du NDVI</h2>
        {history.length === 0 ? (
          <p className="text-gray-500 text-sm">Aucun historique NDVI pour l'instant. Cliquez sur "Actualiser".</p>
        ) : (
          <LineChart data={chartData} />
        )}
      </div>
    </div>
  )
}
