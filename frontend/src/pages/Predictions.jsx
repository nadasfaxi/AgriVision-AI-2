import { useEffect, useState } from 'react'
import api from '../api/client'

export default function Predictions() {
  const [parcels, setParcels] = useState([])
  const [selected, setSelected] = useState('')
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/api/parcels').then((res) => setParcels(res.data))
  }, [])

  const loadPredictions = async (parcelId) => {
    setSelected(parcelId)
    const res = await api.get(`/api/predictions/parcels/${parcelId}`)
    setPredictions(res.data)
  }

  const runForecast = async (type) => {
    setLoading(true)
    try {
      const endpoint = type === 'ndvi' ? 'ndvi-forecast' : 'water-stress'
      await api.post(`/api/predictions/parcels/${selected}/${endpoint}`)
      loadPredictions(selected)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Predictions IA</h1>

      <select value={selected} onChange={(e) => loadPredictions(e.target.value)} className="border rounded-lg px-3 py-2 dark:bg-gray-700 w-full max-w-md">
        <option value="">-- Choisir une parcelle --</option>
        {parcels.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>

      {selected && (
        <div className="flex gap-3">
          <button disabled={loading} onClick={() => runForecast('ndvi')} className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
            Prevoir le NDVI (7 jours)
          </button>
          <button disabled={loading} onClick={() => runForecast('stress')} className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
            Evaluer le risque de stress hydrique
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-700 text-left">
            <tr>
              <th className="p-3">Modele</th>
              <th className="p-3">NDVI prevu</th>
              <th className="p-3">Niveau de risque</th>
              <th className="p-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {predictions.map((p) => (
              <tr key={p.id} className="border-t dark:border-gray-700">
                <td className="p-3">{p.model_type}</td>
                <td className="p-3">{p.ndvi_predicted ?? '-'}</td>
                <td className="p-3">{p.risk_level ?? '-'}</td>
                <td className="p-3">{new Date(p.created_at).toLocaleString('fr-FR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
