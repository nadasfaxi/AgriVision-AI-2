import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet-draw'
import 'leaflet-draw/dist/leaflet.draw.css'
import { LayerGroup, LayersControl, MapContainer, Marker, Polygon, Popup, TileLayer, useMap } from 'react-leaflet'
import api from '../api/client'

const CULTURES = ['ble', 'mais', 'tomate', 'olive', 'agrume', 'vigne']
const CULTURE_LABELS = {
  ble: 'Ble',
  mais: 'Mais',
  tomate: 'Tomate',
  olive: 'Olive',
  agrume: 'Agrume',
  vigne: 'Vigne',
}
const EMPTY_FORM = { name: '', crop_type: 'ble' }

const formatNumber = (value, digits = 4) => (
  Number.isFinite(value) ? value.toFixed(digits) : ''
)

const getPolygonDetails = (latLngs, source = 'draw') => {
  const polygon = latLngs.map((point) => ({ lat: point.lat, lng: point.lng }))
  const bounds = L.latLngBounds(latLngs)
  const center = bounds.getCenter()
  const surfaceHa = L.GeometryUtil.geodesicArea(latLngs) / 10000

  return {
    polygon,
    center: { lat: center.lat, lng: center.lng },
    surfaceHa,
    source,
  }
}

function TraceControl({ active, initialPolygon, resetKey, onTraceChange, onTraceDeleted }) {
  const map = useMap()
  const activeHandlerRef = useRef(null)
  const freehandRef = useRef({
    enabled: false,
    drawing: false,
    points: [],
    preview: null,
  })

  useEffect(() => {
    if (!active) return undefined

    const drawnItems = new L.FeatureGroup()
    map.addLayer(drawnItems)

    const stopActiveHandler = () => {
      if (activeHandlerRef.current) {
        activeHandlerRef.current.disable()
        activeHandlerRef.current = null
      }
    }

    const stopFreehandPreview = () => {
      const freehand = freehandRef.current
      if (freehand.preview) {
        map.removeLayer(freehand.preview)
        freehand.preview = null
      }
      freehand.drawing = false
      freehand.points = []
      map.dragging.enable()
    }

    const setFreehandEnabled = (enabled) => {
      freehandRef.current.enabled = enabled
      map.getContainer().style.cursor = enabled ? 'crosshair' : ''
      if (!enabled) stopFreehandPreview()
    }

    const clearTrace = () => {
      stopActiveHandler()
      stopFreehandPreview()
      drawnItems.clearLayers()
      onTraceDeleted()
    }

    const cancelCurrentTool = () => {
      stopActiveHandler()
      setFreehandEnabled(false)
    }

    const activateHandler = (handler) => {
      stopActiveHandler()
      setFreehandEnabled(false)
      drawnItems.clearLayers()
      activeHandlerRef.current = handler
      handler.enable()
    }

    const setCurrentLayer = (layer, source = 'draw') => {
      drawnItems.clearLayers()
      layer.on('edit', () => onTraceChange(layer, source))
      drawnItems.addLayer(layer)
      onTraceChange(layer, source)
    }

    const activateEdit = () => {
      if (!drawnItems.getLayers().length) return
      stopActiveHandler()
      setFreehandEnabled(false)
      activeHandlerRef.current = new L.EditToolbar.Edit(map, {
        featureGroup: drawnItems,
        selectedPathOptions: {
          color: '#22c55e',
          fillColor: '#22c55e',
          fillOpacity: 0.18,
        },
      })
      activeHandlerRef.current.enable()
    }

    const buttonStyle = [
      'display:block',
      'width:100%',
      'border:0',
      'background:white',
      'color:#111827',
      'font-size:12px',
      'font-weight:700',
      'text-align:left',
      'padding:8px 10px',
      'cursor:pointer',
    ].join(';')

    const traceControl = L.control({ position: 'topleft' })
    traceControl.onAdd = () => {
      const container = L.DomUtil.create('div')
      container.style.background = 'white'
      container.style.border = '1px solid rgba(17, 24, 39, 0.16)'
      container.style.borderRadius = '10px'
      container.style.boxShadow = '0 10px 30px rgba(15, 23, 42, 0.18)'
      container.style.overflow = 'hidden'
      container.style.minWidth = '138px'
      container.style.marginTop = '64px'

      const title = L.DomUtil.create('div', '', container)
      title.textContent = 'Tracer'
      title.style.padding = '8px 10px'
      title.style.fontSize = '11px'
      title.style.fontWeight = '800'
      title.style.textTransform = 'uppercase'
      title.style.letterSpacing = '0.04em'
      title.style.color = '#6b7280'
      title.style.borderBottom = '1px solid #e5e7eb'

      const addButton = (label, onClick, danger = false) => {
        const button = L.DomUtil.create('button', '', container)
        button.type = 'button'
        button.textContent = label
        button.setAttribute('style', buttonStyle)
        if (danger) button.style.color = '#dc2626'
        L.DomEvent.on(button, 'click', L.DomEvent.stop)
        L.DomEvent.on(button, 'click', onClick)
        return button
      }

      addButton('Polygone par points', () => {
        activateHandler(new L.Draw.Polygon(map, {
          allowIntersection: true,
          showArea: true,
          shapeOptions: { color: '#16a34a', weight: 3, fillOpacity: 0.18 },
        }))
      })
      addButton('Dessin libre', () => {
        stopActiveHandler()
        drawnItems.clearLayers()
        onTraceDeleted()
        setFreehandEnabled(true)
      })
      addButton('Modifier', activateEdit)
      addButton('Annuler outil', cancelCurrentTool)
      addButton('Effacer', clearTrace, true)

      L.DomEvent.disableClickPropagation(container)
      L.DomEvent.disableScrollPropagation(container)
      return container
    }

    traceControl.addTo(map)

    if (initialPolygon?.length >= 3) {
      const initialLayer = L.polygon(
        initialPolygon.map((point) => [point.lat, point.lng]),
        {
          color: '#16a34a',
          weight: 3,
          fillOpacity: 0.18,
        }
      )
      setCurrentLayer(initialLayer)
      map.fitBounds(initialLayer.getBounds(), { padding: [40, 40], maxZoom: 17 })
    }

    const handleCreated = (event) => {
      setCurrentLayer(event.layer)
    }

    const handleEdited = (event) => {
      event.layers.eachLayer((layer) => onTraceChange(layer))
    }

    const startFreehand = (event) => {
      const freehand = freehandRef.current
      if (!freehand.enabled || event.originalEvent.button !== 0) return

      freehand.drawing = true
      freehand.points = [event.latlng]
      map.dragging.disable()
      freehand.preview = L.polyline([event.latlng], {
        color: '#16a34a',
        weight: 3,
        opacity: 0.9,
      }).addTo(map)
    }

    const continueFreehand = (event) => {
      const freehand = freehandRef.current
      if (!freehand.enabled || !freehand.drawing) return

      const lastPoint = freehand.points[freehand.points.length - 1]
      if (lastPoint && map.distance(lastPoint, event.latlng) < 1.5) return

      freehand.points = [...freehand.points, event.latlng]
      freehand.preview?.setLatLngs(freehand.points)
    }

    const finishFreehand = () => {
      const freehand = freehandRef.current
      if (!freehand.enabled || !freehand.drawing) return

      const points = freehand.points
      stopFreehandPreview()
      if (points.length < 3) return

      const layer = L.polygon(points, {
        color: '#16a34a',
        weight: 3,
        fillOpacity: 0.18,
      })
      setCurrentLayer(layer, 'freehand')
    }

    map.on(L.Draw.Event.CREATED, handleCreated)
    map.on(L.Draw.Event.EDITED, handleEdited)
    map.on('mousedown', startFreehand)
    map.on('mousemove', continueFreehand)
    map.on('mouseup', finishFreehand)
    map.on('mouseout', finishFreehand)

    return () => {
      map.off(L.Draw.Event.CREATED, handleCreated)
      map.off(L.Draw.Event.EDITED, handleEdited)
      map.off('mousedown', startFreehand)
      map.off('mousemove', continueFreehand)
      map.off('mouseup', finishFreehand)
      map.off('mouseout', finishFreehand)
      stopActiveHandler()
      stopFreehandPreview()
      map.removeControl(traceControl)
      map.removeLayer(drawnItems)
      map.getContainer().style.cursor = ''
    }
  }, [active, initialPolygon, map, onTraceChange, onTraceDeleted, resetKey])

  return null
}

export default function Parcels() {
  const [parcels, setParcels] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [drawnParcel, setDrawnParcel] = useState(null)
  const [drawKey, setDrawKey] = useState(0)
  const [editingParcel, setEditingParcel] = useState(null)

  useEffect(() => {
    const autoFillLocationName = async () => {
      if (!showForm || !drawnParcel || editingParcel) return
      if (form.name?.trim()) return

      const { lat, lng } = drawnParcel.center
      try {
        const params = new URLSearchParams({
          latitude: lat,
          longitude: lng,
          language: 'fr',
          count: '1',
        })
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?${params.toString()}`)
        if (!response.ok) throw new Error('reverse geocoding failed')
        const data = await response.json()
        const place = data?.results?.[0]

        const nameParts = [place?.name, place?.locality, place?.admin1, place?.country]
          .filter(Boolean)
          .map((value) => value.trim())
          .filter((value, index, arr) => arr.indexOf(value) === index)

        const fallbackName = `Parcelle ${lat.toFixed(3)}°, ${lng.toFixed(3)}°`
        const autoName = nameParts.length > 0 ? nameParts.join(', ') : fallbackName

        setForm((current) => ({
          ...current,
          name: current.name?.trim() ? current.name : autoName,
        }))
      } catch {
        setForm((current) => ({
          ...current,
          name: current.name?.trim() ? current.name : `Parcelle ${drawnParcel.center.lat.toFixed(3)}°, ${drawnParcel.center.lng.toFixed(3)}°`,
        }))
      }
    }

    autoFillLocationName()
  }, [showForm, drawnParcel, editingParcel, form.name])

  const loadParcels = () => api.get('/api/parcels').then((res) => setParcels(res.data))

  useEffect(() => { loadParcels() }, [])

  const resetForm = () => {
    setForm(EMPTY_FORM)
    setDrawnParcel(null)
    setEditingParcel(null)
    setDrawKey((key) => key + 1)
  }

  const toggleForm = () => {
    if (showForm) resetForm()
    setShowForm(!showForm)
  }

  const handleTraceChange = useCallback((layer, source = 'draw') => {
    const latLngs = layer.getLatLngs()[0] || []
    if (latLngs.length < 3) return
    setDrawnParcel(getPolygonDetails(latLngs, source))
  }, [])

  const handleTraceDeleted = useCallback(() => {
    setDrawnParcel(null)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!drawnParcel) {
      alert('Tracez le polygone de la parcelle sur la carte avant d enregistrer.')
      return
    }

    const payload = {
      ...form,
      lat: drawnParcel.center.lat,
      lng: drawnParcel.center.lng,
      surface_ha: drawnParcel.surfaceHa,
      polygon_coordinates: drawnParcel.polygon,
    }

    if (editingParcel) {
      await api.put(`/api/parcels/${editingParcel.id}`, payload)
    } else {
      await api.post('/api/parcels', payload)
    }

    setShowForm(false)
    resetForm()
    loadParcels()
  }

  const handleEdit = (parcel) => {
    const polygon = parcel.polygon_coordinates?.length
      ? parcel.polygon_coordinates
      : [
        { lat: parcel.lat + 0.0005, lng: parcel.lng - 0.0005 },
        { lat: parcel.lat + 0.0005, lng: parcel.lng + 0.0005 },
        { lat: parcel.lat - 0.0005, lng: parcel.lng + 0.0005 },
        { lat: parcel.lat - 0.0005, lng: parcel.lng - 0.0005 },
      ]

    setEditingParcel({ ...parcel, polygon_coordinates: polygon })
    setForm({ name: parcel.name, crop_type: parcel.crop_type })
    setDrawnParcel(getPolygonDetails(polygon.map((point) => L.latLng(point.lat, point.lng))))
    setShowForm(true)
    setDrawKey((key) => key + 1)
  }

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cette parcelle ?')) return
    await api.delete(`/api/parcels/${id}`)
    loadParcels()
  }

  const center = parcels.length ? [parcels[0].lat, parcels[0].lng] : [36.8, 10.18]
  const hasDrawnParcel = Boolean(drawnParcel)

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Mes parcelles</h1>
        <button onClick={toggleForm} className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
          {showForm ? 'Annuler' : '+ Ajouter une parcelle'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
          {editingParcel ? (
            <div className="mb-4 rounded-lg border border-emerald-400/15 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-300">
              Modification de la parcelle : {editingParcel.name}
            </div>
          ) : null}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-end">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
              <div className="xl:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">Nom de la parcelle</label>
                <input placeholder="Ex: Parcelle nord" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-gray-100 placeholder:text-gray-600 outline-none transition focus:border-emerald-400/40 focus:bg-white/[0.06]" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">Culture</label>
                <select value={form.crop_type} onChange={(e) => setForm({ ...form, crop_type: e.target.value })} className="w-full rounded-lg border border-white/[0.08] bg-[#172617] px-3 py-2 text-gray-100 outline-none transition focus:border-emerald-400/40 focus:bg-[#1c2e1c]">
                  {CULTURES.map((c) => (
                    <option key={c} value={c} className="bg-[#172617] text-gray-100">
                      {CULTURE_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">Surface</label>
                <input value={hasDrawnParcel ? `${formatNumber(drawnParcel.surfaceHa, 4)} ha` : 'A tracer'} readOnly className="w-full rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-gray-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-gray-400 mb-1.5">Centre GPS</label>
                <input value={hasDrawnParcel ? `${formatNumber(drawnParcel.center.lat, 5)}, ${formatNumber(drawnParcel.center.lng, 5)}` : 'A tracer'} readOnly className="w-full rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-gray-400 outline-none" />
              </div>
            </div>
            <button type="submit" className="rounded-lg bg-emerald-500 px-5 py-2 font-bold text-white shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-400 disabled:shadow-none" disabled={!hasDrawnParcel}>
              {editingParcel ? 'Mettre a jour' : 'Enregistrer'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700" style={{ height: showForm ? '560px' : '420px' }}>
        <MapContainer center={center} zoom={parcels.length ? 15 : 7} style={{ height: '100%', width: '100%' }}>
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="Satellite annotee">
              <LayerGroup>
                <TileLayer
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  attribution="Tiles &copy; Esri"
                  maxZoom={19}
                />
                <TileLayer
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
                  attribution="Routes &copy; Esri"
                  maxZoom={19}
                />
                <TileLayer
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                  attribution="Lieux &copy; Esri"
                  maxZoom={19}
                />
              </LayerGroup>
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Plan">
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="&copy; OpenStreetMap"
                maxZoom={19}
              />
            </LayersControl.BaseLayer>
          </LayersControl>
          {showForm && (
            <TraceControl
              active={showForm}
              initialPolygon={editingParcel?.polygon_coordinates}
              resetKey={drawKey}
              onTraceChange={handleTraceChange}
              onTraceDeleted={handleTraceDeleted}
            />
          )}
          {parcels.map((p) => (
            <Fragment key={p.id}>
              {p.id !== editingParcel?.id && p.polygon_coordinates?.length ? (
                <Polygon
                  positions={p.polygon_coordinates.map((point) => [point.lat, point.lng])}
                  pathOptions={{ color: '#16a34a', weight: 2, fillOpacity: 0.15 }}
                >
                  <Popup>{p.name} - {p.crop_type}</Popup>
                </Polygon>
              ) : null}
              {p.id !== editingParcel?.id ? (
                <Marker position={[p.lat, p.lng]}>
                  <Popup>{p.name} - {p.crop_type}</Popup>
                </Marker>
              ) : null}
            </Fragment>
          ))}
        </MapContainer>
      </div>

      <div className="rounded-xl overflow-hidden border border-white/[0.06] bg-[#0f1a10] shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
        <table className="w-full text-sm text-gray-200">
          <thead className="bg-white/[0.04] text-left text-[11px] uppercase tracking-wider text-gray-400">
            <tr>
              <th className="px-5 py-4 font-bold">Nom</th>
              <th className="px-5 py-4 font-bold">Culture</th>
              <th className="px-5 py-4 font-bold">Surface</th>
              <th className="px-5 py-4 font-bold">Irrigation</th>
              <th className="px-5 py-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {parcels.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-5 py-10 text-center text-sm text-gray-500">
                  Aucune parcelle enregistree.
                </td>
              </tr>
            ) : null}
            {parcels.map((p) => (
              <tr key={p.id} className="transition-colors hover:bg-white/[0.035]">
                <td className="px-5 py-4">
                  <Link to={`/parcelles/${p.id}`} className="font-semibold text-white hover:text-emerald-300 transition-colors">
                    {p.name}
                  </Link>
                  <div className="mt-1 text-xs text-gray-500">
                    {formatNumber(p.lat, 5)}, {formatNumber(p.lng, 5)}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-emerald-300">
                    {CULTURE_LABELS[p.crop_type] || p.crop_type}
                  </span>
                </td>
                <td className="px-5 py-4 font-semibold text-gray-100">
                  {formatNumber(Number(p.surface_ha), 3)} ha
                </td>
                <td className="px-5 py-4 text-gray-300">
                  {p.irrigation_method || 'Non defini'}
                </td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => handleEdit(p)} className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-400/15 transition-colors">
                      Modifier
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="rounded-md border border-red-400/20 bg-red-400/10 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-400/15 transition-colors">
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
