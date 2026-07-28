import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Line as LineChart } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler
} from 'chart.js'
import api from '../api/client'

// Enregistrement de Filler pour le remplissage sous la courbe
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

const ALERT_STYLES = {
  critical: 'border-red-500/30 bg-red-500/5 text-red-400 shadow-[inset_0_0_15px_rgba(239,68,68,0.05)]',
  warning: 'border-amber-500/30 bg-amber-500/5 text-amber-400 shadow-[inset_0_0_15px_rgba(245,158,11,0.05)]',
  success: 'border-green-500/30 bg-green-500/5 text-green-400 shadow-[inset_0_0_15px_rgba(34,197,94,0.05)]',
}

export default function ParcelDetail() {
  const { id } = useParams()
  const [parcel, setParcel] = useState(null)
  const [history, setHistory] = useState([])
  const [interpretation, setInterpretation] = useState(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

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
    setIsRefreshing(true)
    try {
      await api.post(`/api/ndvi/parcels/${id}/refresh`)
      await load()
    } catch (err) {
      console.error(err)
    } finally {
      setIsRefreshing(false)
    }
  }

  if (!parcel) return (
    <div className="h-96 flex items-center justify-center text-gray-500 text-sm font-medium tracking-wide">
      <span className="w-2 h-2 rounded-full bg-green-500 animate-ping mr-2" />
      Analyse des données géospatiales...
    </div>
  )

  // Configuration graphique optimisée pour le thème sombre
  const chartData = {
    labels: history.map((h) => new Date(h.recorded_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })),
    datasets: [
      {
        label: 'Indice NDVI',
        data: history.map((h) => h.ndvi_value),
        borderColor: '#10b981', // Émeraude brillant
        backgroundColor: (context) => {
          const ctx = context.chart.ctx
          const gradient = ctx.createLinearGradient(0, 0, 0, 300)
          gradient.addColorStop(0, 'rgba(16, 185, 129, 0.24)')
          gradient.addColorStop(1, 'rgba(16, 185, 129, 0.01)')
          return gradient
        },
        tension: 0.35,
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#0a120b',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0d190e',
        titleColor: '#9ca3af',
        bodyColor: '#fff',
        borderColor: 'rgba(255,255,255,0.08)',
        borderWidth: 1,
        padding: 12,
        boxPadding: 4,
        cornerRadius: 8,
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.03)' },
        ticks: { color: '#6b7280', font: { size: 11, weight: 'bold' } }
      },
      y: {
        min: 0,
        max: 1,
        grid: { color: 'rgba(255, 255, 255, 0.03)' },
        ticks: { color: '#6b7280', font: { size: 11 } }
      }
    }
  }

  const alertStyle = interpretation 
    ? (ALERT_STYLES[interpretation.alert] || ALERT_STYLES.success)
    : ALERT_STYLES.success

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4">
      {/* Top Banner Navigation/Actions */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white/[0.01] border border-white/[0.04] p-6 rounded-2xl backdrop-blur-xl">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
            <span>🗺️</span> {parcel.name}
          </h1>
          <div className="flex items-center gap-2 text-sm text-gray-400 mt-1">
            <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] text-xs font-bold text-gray-300 uppercase tracking-wide">
              {parcel.crop_type}
            </span>
            <span>•</span>
            <span className="font-semibold text-emerald-400">{parcel.surface_ha} Hectares</span>
          </div>
        </div>
        
        <button 
          onClick={refreshNdvi} 
          disabled={isRefreshing}
          className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-[0_4px_20px_rgba(34,197,94,0.1)] active:scale-[0.98] disabled:opacity-40 shrink-0 cursor-pointer"
        >
          {isRefreshing ? 'Requête Sentinel-2 en cours...' : 'Actualiser le NDVI'}
        </button>
      </div>

      {/* Interpretation Model Output */}
      {interpretation && (
        <div className={`border p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in ${alertStyle}`}>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-black tracking-widest opacity-60">Diagnostic IA</span>
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
              <span className="text-sm font-black">NDVI actuel : {interpretation.ndvi_value}</span>
            </div>
            <p className="text-sm opacity-90 leading-relaxed font-medium">
              {interpretation.label}.
            </p>
          </div>
          {interpretation.action && (
            <div className="text-xs font-bold px-3.5 py-2 rounded-lg bg-white/5 border border-white/10 uppercase tracking-wider self-start md:self-center">
              💡 {interpretation.action}
            </div>
          )}
        </div>
      )}

      {/* Main Graph Card */}
      <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.06] rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-black text-white text-base tracking-tight">Évolution de la biomasse</h2>
            <p className="text-xs text-gray-500 mt-0.5">Historique d'imagerie composite réflectance (proche infrarouge / rouge).</p>
          </div>
          {history.length > 0 && (
            <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-500 px-2 py-0.5 rounded border border-emerald-500/20 bg-emerald-500/5">
              Live Data
            </span>
          )}
        </div>

        {history.length === 0 ? (
          <div className="border border-dashed border-white/[0.04] rounded-xl p-12 flex flex-col items-center justify-center text-center text-gray-500 min-h-[300px]">
            <span className="text-2xl mb-2">🛰️</span>
            <p className="text-sm font-medium">Aucun historique NDVI pour l'instant.</p>
            <p className="text-xs text-gray-600 mt-1 max-w-xs">Cliquez sur le bouton d'actualisation en haut pour extraire les spectres de Sentinel-2.</p>
          </div>
        ) : (
          <div className="h-80 w-full">
            <LineChart data={chartData} options={chartOptions} />
          </div>
        )}
      </div>
    </div>
  )
}