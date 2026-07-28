import { useEffect, useState } from 'react'
import api from '../api/client'

export default function Predictions() {
  const [parcels, setParcels] = useState([])
  const [selected, setSelected] = useState('')
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    api.get('/api/parcels').then((res) => setParcels(res.data))
  }, [])

  const loadPredictions = async (parcelId) => {
    setSelected(parcelId)
    setError('')
    setStatus('')
    if (!parcelId) {
      setPredictions([])
      return
    }
    const res = await api.get(`/api/predictions/parcels/${parcelId}`)
    setPredictions(res.data)
  }

  const runForecast = async (type) => {
    if (!selected) return
    setLoading(true)
    setError('')
    setStatus('')
    try {
      const endpoint = type === 'ndvi' ? 'ndvi-forecast' : 'water-stress'
      const predictionUrl = `/api/predictions/parcels/${selected}/${endpoint}`
      try {
        await api.post(predictionUrl)
      } catch (requestError) {
        // A new parcel has no NDVI history yet. Create the first available
        // observation through the existing NDVI flow, then run the request once.
        if (requestError.response?.status !== 404) throw requestError
        setStatus('Initialisation des données NDVI de la parcelle…')
        await api.post(`/api/ndvi/parcels/${selected}/refresh`)
        await api.post(predictionUrl)
      }
      await loadPredictions(selected)
      setStatus(type === 'ndvi' ? 'Prévision NDVI générée avec succès.' : 'Évaluation du stress hydrique générée avec succès.')
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.detail || 'La prédiction n’a pas pu être générée. Vérifiez la connexion au serveur puis réessayez.')
    } finally {
      setLoading(false)
    }
  }

  // Helper pour styliser les badges de risque
  const getRiskStyle = (risk) => {
    if (!risk) return 'text-gray-500 bg-white/[0.02] border-white/[0.04]'
    const r = risk.toLowerCase()
    if (r.includes('high') || r.includes('élevé') || r.includes('critique')) {
      return 'text-red-400 bg-red-500/5 border-red-500/20'
    }
    if (r.includes('mod') || r.includes('moyen') || r.includes('warn')) {
      return 'text-amber-400 bg-amber-500/5 border-amber-500/20'
    }
    return 'text-green-400 bg-green-500/5 border-green-500/20'
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4">
      
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 bg-white/[0.01] border border-white/[0.04] p-6 rounded-2xl backdrop-blur-xl">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
            <span>🤖</span> Prédictions & Intelligence Artificielle
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">Modélisation prédictive de la biomasse et évaluation du stress hydrique par Deep Learning.</p>
        </div>
      </div>

      {/* Control Panel Card */}
      <div className="bg-white/[0.01] border border-white/[0.06] p-6 rounded-2xl backdrop-blur-xl space-y-6">
        <div className="flex flex-col gap-2 max-w-md">
          <label className="text-[11px] font-black uppercase tracking-wider text-gray-400">Sélectionner une cible parcellaire</label>
          <select 
            value={selected} 
            onChange={(e) => loadPredictions(e.target.value)} 
            className="bg-[#0d190e] border border-white/[0.08] focus:border-green-500/50 rounded-xl px-4 py-3 text-sm text-white outline-none transition-colors cursor-pointer w-full"
          >
            <option value="" className="bg-[#0a120b] text-gray-500">-- Choisir une parcelle active --</option>
            {parcels.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#0a120b]">{p.name} ({p.crop_type})</option>
            ))}
          </select>
        </div>

        {/* Trigger AI Models */}
        {selected && (
          <div className="pt-2 flex flex-col sm:flex-row gap-3 animate-fade-in">
            <button 
              disabled={loading} 
              onClick={() => runForecast('ndvi')} 
              className="bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/20 hover:border-green-500/40 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer transition-all active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <span>📈</span> {loading ? 'Calculs IA...' : 'Prévoir le NDVI (7 jours)'}
            </button>
            <button 
              disabled={loading} 
              onClick={() => runForecast('stress')} 
              className="bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 hover:border-orange-500/40 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer transition-all active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <span>💧</span> {loading ? 'Analyse hydrique...' : 'Évaluer le risque de stress hydrique'}
            </button>
          </div>
        )}

        {status ? (
          <p className="animate-fade-in rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-200">
            {status}
          </p>
        ) : null}
        {error ? (
          <p className="animate-fade-in rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm font-semibold text-red-200">
            {error}
          </p>
        ) : null}
      </div>

      {/* Predictions Analytical Table */}
      <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.06] rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <h2 className="font-black text-white text-base tracking-tight">Journal des inférences</h2>
            <p className="text-xs text-gray-500 mt-0.5">Historique des résultats générés par les réseaux de neurones d'AgriVision.</p>
          </div>
        </div>

        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-white/[0.06] text-left text-gray-400 text-[11px] uppercase tracking-widest font-black select-none bg-white/[0.01]">
              <th className="p-4 pl-6">Architecture Modèle</th>
              <th className="p-4">NDVI Prévu (Moyenne)</th>
              <th className="p-4">Statut / Niveau de Risque</th>
              <th className="p-4 pr-6 text-right">Horodatage Inférence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {predictions.length === 0 ? (
              <tr>
                <td colSpan="4" className="p-12 text-center text-gray-500 text-sm font-medium">
                  {selected ? 'Aucun rapport prédictif disponible pour cette parcelle. Lancez une simulation ci-dessus.' : 'Veuillez sélectionner une parcelle pour charger ses logs prédictifs.'}
                </td>
              </tr>
            ) : (
              predictions.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.01] transition-colors group">
                  <td className="p-4 pl-6 font-bold text-gray-200 tracking-tight">
                    <span className="px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.06] text-[10px] font-mono text-gray-400 uppercase mr-2 tracking-normal">
                      {p.model_type}
                    </span>
                  </td>
                  <td className="p-4">
                    {p.ndvi_predicted !== null && p.ndvi_predicted !== undefined ? (
                      <span className="text-emerald-400 font-mono font-bold text-sm">{Number(p.ndvi_predicted).toFixed(3)}</span>
                    ) : (
                      <span className="text-gray-600 font-mono">-</span>
                    )}
                  </td>
                  <td className="p-4">
                    {p.risk_level ? (
                      <span className={`px-2.5 py-0.5 rounded border text-xs font-bold uppercase tracking-wider ${getRiskStyle(p.risk_level)}`}>
                        {p.risk_level}
                      </span>
                    ) : (
                      <span className="text-gray-600 font-mono">-</span>
                    )}
                  </td>
                  <td className="p-4 pr-6 text-right text-xs text-gray-400 font-medium font-mono">
                    {new Date(p.created_at).toLocaleString('fr-FR', {
                      day: '2-digit', month: '2-digit', year: 'numeric',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
