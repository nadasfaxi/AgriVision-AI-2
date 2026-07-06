import { useEffect, useState } from 'react'
import api from '../api/client'

export default function Irrigation() {
  const [parcels, setParcels] = useState([])
  const [form, setForm] = useState({
    parcel_id: '', crop_type: 'ble', surface_ha: '', irrigation_method: 'goutte-a-goutte',
    ndvi_current: '', temp_c: '', humidity_pct: '', wind_speed_ms: '',
  })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/api/parcels').then((res) => setParcels(res.data))
  }, [])

  const handleParcelChange = (parcelId) => {
    const p = parcels.find((x) => x.id === parcelId)
    setForm({
      ...form,
      parcel_id: parcelId,
      crop_type: p?.crop_type || form.crop_type,
      surface_ha: p?.surface_ha || '',
      irrigation_method: p?.irrigation_method || 'goutte-a-goutte',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setResult(null)
    try {
      const res = await api.post('/api/irrigation/calculate', {
        ...form,
        surface_ha: parseFloat(form.surface_ha),
        ndvi_current: parseFloat(form.ndvi_current),
        temp_c: parseFloat(form.temp_c),
        humidity_pct: parseFloat(form.humidity_pct),
        wind_speed_ms: parseFloat(form.wind_speed_ms),
      })
      setResult(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur de calcul')
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Calculateur d'irrigation (FAO-56 Penman-Monteith)</h1>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm grid grid-cols-2 gap-4">
        <select value={form.parcel_id} onChange={(e) => handleParcelChange(e.target.value)} required className="border rounded-lg px-3 py-2 dark:bg-gray-700 col-span-2">
          <option value="">-- Choisir une parcelle --</option>
          {parcels.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.crop_type})</option>)}
        </select>

        <select value={form.irrigation_method} onChange={(e) => setForm({ ...form, irrigation_method: e.target.value })} className="border rounded-lg px-3 py-2 dark:bg-gray-700">
          <option value="goutte-a-goutte">Goutte-a-goutte</option>
          <option value="aspersion">Aspersion</option>
          <option value="gravitaire">Gravitaire</option>
        </select>

        <input type="number" step="0.01" placeholder="NDVI actuel (0-1)" value={form.ndvi_current} onChange={(e) => setForm({ ...form, ndvi_current: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />
        <input type="number" step="0.1" placeholder="Temperature (°C)" value={form.temp_c} onChange={(e) => setForm({ ...form, temp_c: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />
        <input type="number" step="0.1" placeholder="Humidite (%)" value={form.humidity_pct} onChange={(e) => setForm({ ...form, humidity_pct: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />
        <input type="number" step="0.1" placeholder="Vent (m/s)" value={form.wind_speed_ms} onChange={(e) => setForm({ ...form, wind_speed_ms: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />

        <button type="submit" className="col-span-2 bg-primary-500 hover:bg-primary-600 text-white py-2 rounded-lg font-medium">
          Calculer les besoins en eau
        </button>
      </form>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      {result && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm grid grid-cols-2 md:grid-cols-4 gap-4">
          <ResultCard label="ETP ajuste" value={`${result.etp_mm_day} mm/j`} />
          <ResultCard label="Besoin en eau total" value={`${result.water_needed_m3} m³`} />
          <ResultCard label="Date optimale" value={new Date(result.optimal_date).toLocaleString('fr-FR')} />
          <ResultCard label="Duree d'irrigation" value={`${result.duration_min} min`} />
        </div>
      )}
    </div>
  )
}

function ResultCard({ label, value }) {
  return (
    <div className="border rounded-lg p-4 dark:border-gray-700">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-bold text-lg text-primary-600">{value}</p>
    </div>
  )
}
