import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import api from '../api/client'

const CULTURES = ['ble', 'mais', 'tomate', 'olive', 'agrume', 'vigne']

export default function Parcels() {
  const [parcels, setParcels] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', lat: '', lng: '', surface_ha: '', crop_type: 'ble' })

  const loadParcels = () => api.get('/api/parcels').then((res) => setParcels(res.data))

  useEffect(() => { loadParcels() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    await api.post('/api/parcels', {
      ...form,
      lat: parseFloat(form.lat),
      lng: parseFloat(form.lng),
      surface_ha: parseFloat(form.surface_ha),
    })
    setShowForm(false)
    setForm({ name: '', lat: '', lng: '', surface_ha: '', crop_type: 'ble' })
    loadParcels()
  }

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cette parcelle ?')) return
    await api.delete(`/api/parcels/${id}`)
    loadParcels()
  }

  const center = parcels.length ? [parcels[0].lat, parcels[0].lng] : [36.8, 10.18]

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Mes parcelles</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
          + Ajouter une parcelle
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm grid grid-cols-2 gap-4">
          <input placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />
          <select value={form.crop_type} onChange={(e) => setForm({ ...form, crop_type: e.target.value })} className="border rounded-lg px-3 py-2 dark:bg-gray-700">
            {CULTURES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="Latitude" type="number" step="any" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />
          <input placeholder="Longitude" type="number" step="any" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />
          <input placeholder="Surface (ha)" type="number" step="any" value={form.surface_ha} onChange={(e) => setForm({ ...form, surface_ha: e.target.value })} required className="border rounded-lg px-3 py-2 dark:bg-gray-700" />
          <button type="submit" className="bg-primary-500 text-white rounded-lg px-4 py-2 font-medium">Enregistrer</button>
        </form>
      )}

      <div className="rounded-xl overflow-hidden shadow-sm" style={{ height: '350px' }}>
        <MapContainer center={center} zoom={7} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
          {parcels.map((p) => (
            <Marker key={p.id} position={[p.lat, p.lng]}>
              <Popup>{p.name} · {p.crop_type}</Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-700 text-left">
            <tr>
              <th className="p-3">Nom</th>
              <th className="p-3">Culture</th>
              <th className="p-3">Surface</th>
              <th className="p-3">Irrigation</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {parcels.map((p) => (
              <tr key={p.id} className="border-t dark:border-gray-700">
                <td className="p-3">
                  <Link to={`/parcelles/${p.id}`} className="text-primary-600 font-medium">{p.name}</Link>
                </td>
                <td className="p-3">{p.crop_type}</td>
                <td className="p-3">{p.surface_ha} ha</td>
                <td className="p-3">{p.irrigation_method}</td>
                <td className="p-3 text-right">
                  <button onClick={() => handleDelete(p.id)} className="text-red-500 text-xs">Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
