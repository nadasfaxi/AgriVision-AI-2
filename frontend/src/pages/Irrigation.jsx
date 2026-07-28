import { useEffect, useMemo, useState } from 'react'
import { Bar } from 'react-chartjs-2'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import api from '../api/client'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const CULTURE_LABELS = {
  ble: 'Ble',
  mais: 'Mais',
  tomate: 'Tomate',
  olive: 'Olive',
  agrume: 'Agrume',
  vigne: 'Vigne',
}

const CALCULATOR_CROPS = ['ble', 'mais', 'tomate', 'olive']
const KC_BY_CROP = { ble: 1.15, mais: 1.2, tomate: 1.15, olive: 0.65 }
const TRIGGER_NET_MM_BY_METHOD = {
  'goutte-a-goutte': 3,
  'micro-asperseur': 4,
  aspersion: 5,
  gravitaire: 8,
}
const IRRIGATION_METHODS = [
  { value: 'goutte-a-goutte', label: 'Goutte-a-goutte', efficiency: 0.9, flowLMinHa: 220 },
  { value: 'aspersion', label: 'Aspersion', efficiency: 0.75, flowLMinHa: 520 },
  { value: 'gravitaire', label: 'Gravitaire', efficiency: 0.5, flowLMinHa: 1100 },
  { value: 'micro-asperseur', label: 'Micro-asperseur', efficiency: 0.85, flowLMinHa: 360 },
]

const PARCEL_COLORS = [
  'bg-emerald-400',
  'bg-sky-400',
  'bg-fuchsia-400',
  'bg-orange-400',
  'bg-cyan-400',
  'bg-violet-400',
  'bg-amber-400',
  'bg-teal-400',
  'bg-lime-400',
  'bg-pink-400',
]

const getParcelColor = (parcelId) => {
  const id = String(parcelId || '')
  const hash = Array.from(id).reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return PARCEL_COLORS[hash % PARCEL_COLORS.length]
}

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: { color: '#9ca3af', boxWidth: 10, font: { size: 11, weight: 'bold' } },
    },
    tooltip: {
      backgroundColor: '#0d190e',
      titleColor: '#f9fafb',
      bodyColor: '#d1d5db',
      borderColor: 'rgba(255,255,255,0.08)',
      borderWidth: 1,
    },
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#9ca3af' } },
    y: {
      grid: { color: 'rgba(255,255,255,0.05)' },
      ticks: { color: '#9ca3af' },
      title: { display: true, text: 'mm/jour', color: '#9ca3af' },
    },
  },
}

function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

const formatNumber = (value, digits = 1) => (Number.isFinite(value) ? value.toFixed(digits) : '0')
const formatDate = (date) => new Intl.DateTimeFormat('fr-FR').format(new Date(date))
const formatShortDate = (date) => new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit' }).format(new Date(date))
const formatMonth = (date) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(date)

const toDateKey = (date) => {
  const value = new Date(date)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

const getMethod = (value) => IRRIGATION_METHODS.find((method) => method.value === value) || IRRIGATION_METHODS[0]

const getWeatherCondition = (day) => {
  if (day.rain >= 5 || [61, 63, 65, 80, 81, 82].includes(day.code)) return 'Pluie'
  if (day.rain >= 0.5 || [3, 45, 48, 51, 53, 55].includes(day.code)) return 'Variable'
  if (day.sun >= 8) return 'Ensoleille'
  return 'Clair'
}

const getWeatherIcon = (condition) => {
  return {
    Pluie: '🌧️',
    Variable: '⛅',
    Ensoleille: '☀️',
    Clair: '🌤️',
  }[condition] || '🌥️'
}

// FAO-56 Hargreaves-Samani: a robust ET0 fallback when the weather provider does
// not expose the complete radiation and vapour-pressure dataset required by
// Penman-Monteith. Ra is calculated from the parcel latitude and calendar day.
const getExtraterrestrialRadiation = (date, latitude) => {
  const dayOfYear = Math.floor((new Date(date) - new Date(new Date(date).getFullYear(), 0, 0)) / 86400000)
  const latitudeRad = (Number(latitude) || 36.8) * Math.PI / 180
  const inverseDistance = 1 + 0.033 * Math.cos((2 * Math.PI * dayOfYear) / 365)
  const solarDeclination = 0.409 * Math.sin(((2 * Math.PI * dayOfYear) / 365) - 1.39)
  const sunsetAngle = Math.acos(Math.min(1, Math.max(-1, -Math.tan(latitudeRad) * Math.tan(solarDeclination))))
  return (24 * 60 / Math.PI) * 0.082 * inverseDistance * (
    sunsetAngle * Math.sin(latitudeRad) * Math.sin(solarDeclination)
    + Math.cos(latitudeRad) * Math.cos(solarDeclination) * Math.sin(sunsetAngle)
  )
}

const computeEt0 = ({ temp, tempMin, tempMax, date }, latitude) => {
  const meanTemp = Number.isFinite(temp) ? temp : ((tempMin || 0) + (tempMax || 0)) / 2
  const temperatureRange = Math.max((tempMax || meanTemp) - (tempMin || meanTemp), 0)
  const radiationEquivalent = getExtraterrestrialRadiation(date || new Date(), latitude) * 0.408
  const et0 = 0.0023 * (meanTemp + 17.8) * Math.sqrt(temperatureRange) * radiationEquivalent
  return Math.min(Math.max(et0, 0), 12)
}

const getEffectiveRain = (rain) => {
  const precipitation = Math.max(Number(rain) || 0, 0)
  if (precipitation <= 5) return precipitation * 0.8
  if (precipitation <= 25) return precipitation * 0.85
  return precipitation * 0.7
}

const computeIrrigationNeeds = ({ cropType, surfaceHa, irrigationMethod, ndvi, weatherDays, latitude }) => {
  const kc = KC_BY_CROP[cropType] || 1
  const method = getMethod(irrigationMethod)
  const rows = weatherDays.map((day) => {
    const et0 = computeEt0(day, latitude)
    const etc = et0 * kc
    const effectiveRain = getEffectiveRain(day.rain)
    const netNeed = Math.max(etc - effectiveRain, 0)
    const grossNeed = netNeed / method.efficiency
    return { ...day, et0, etc, effectiveRain, netNeed, grossNeed }
  })
  const totalGrossMm = rows.reduce((sum, day) => sum + day.grossNeed, 0)
  const totalM3 = totalGrossMm * 10 * surfaceHa
  const triggerNetMm = TRIGGER_NET_MM_BY_METHOD[irrigationMethod] || 4
  let accumulatedNetMm = 0
  const triggerIndex = rows.findIndex((day) => {
    accumulatedNetMm += day.netNeed
    return accumulatedNetMm >= triggerNetMm
  })
  const hasIrrigationNeed = triggerIndex >= 0
  const recommendedMm = hasIrrigationNeed ? accumulatedNetMm / method.efficiency : 0
  const recommendedM3Ha = recommendedMm * 10
  const sessionM3 = recommendedM3Ha * surfaceHa
  const durationMinutes = (sessionM3 * 1000) / Math.max(method.flowLMinHa * surfaceHa, 1)

  return {
    rows,
    totalM3,
    totalLiters: totalM3 * 1000,
    optimalDate: hasIrrigationNeed ? rows[triggerIndex].date : null,
    recommendedMm,
    recommendedM3Ha,
    sessionM3,
    durationMinutes,
    hasIrrigationNeed,
    triggerNetMm,
    stress: ndvi < 0.3 || rows.filter((day) => day.netNeed > 3).length >= 3,
  }
}

const normalizeWeather = (payload) => {
  const daily = payload?.daily
  const hourly = payload?.hourly
  const current = payload?.current_weather
  if (!daily?.time?.length) return { days: [], current: null }

  const humidityByDate = (hourly?.time || []).reduce((groups, time, index) => {
    const dateKey = time.slice(0, 10)
    const humidity = hourly.relative_humidity_2m?.[index]
    if (!Number.isFinite(humidity)) return groups
    return {
      ...groups,
      [dateKey]: [...(groups[dateKey] || []), humidity],
    }
  }, {})

  return {
    current: current ? {
      temp: current.temperature,
      humidity: current.relativehumidity || null,
      wind: current.windspeed,
      code: current.weathercode,
      time: current.time,
    } : null,
    days: daily.time.slice(0, 7).map((date, index) => {
      const tempMax = daily.temperature_2m_max?.[index] ?? 28
      const tempMin = daily.temperature_2m_min?.[index] ?? tempMax - 8
      const rain = daily.precipitation_sum?.[index] ?? 0
      const sunSeconds = daily.sunshine_duration?.[index] ?? 28800
      const humidityValues = humidityByDate[date] || []
      const humidity = humidityValues.length
        ? humidityValues.reduce((sum, value) => sum + value, 0) / humidityValues.length
        : null

      if (!Number.isFinite(tempMax) || !Number.isFinite(tempMin)) return null

      return {
        date: new Date(`${date}T12:00:00`),
        tempMin,
        tempMax,
        temp: (tempMax + tempMin) / 2,
        humidity: Number.isFinite(humidity) ? humidity : 55,
        wind: daily.wind_speed_10m_max?.[index] ? daily.wind_speed_10m_max[index] / 3.6 : 0,
        sun: Math.max(sunSeconds / 3600, 1),
        rain,
        code: daily.weather_code?.[index] ?? 0,
      }
    }).filter(Boolean),
  }
}

const buildMonthDays = (monthDate) => {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1)
  const startOffset = (first.getDay() + 6) % 7
  const start = addDays(first, -startOffset)
  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}

const buildChart = (rows) => ({
  labels: rows.map((day) => new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit' }).format(new Date(day.date))),
  datasets: [
    { label: 'ET0', data: rows.map((day) => Number(day.et0.toFixed(2))), backgroundColor: 'rgba(56, 189, 248, 0.74)', borderRadius: 4 },
    { label: 'ETc', data: rows.map((day) => Number(day.etc.toFixed(2))), backgroundColor: 'rgba(34, 197, 94, 0.74)', borderRadius: 4 },
    { label: 'Besoin net', data: rows.map((day) => Number(day.netNeed.toFixed(2))), backgroundColor: 'rgba(245, 158, 11, 0.78)', borderRadius: 4 },
  ],
})

const getEventDateTime = (event) => {
  const date = new Date(event.date)
  if (!event.startTime) return date
  const [hours, minutes] = event.startTime.split(':').map(Number)
  const dateTime = new Date(date)
  dateTime.setHours(hours, minutes, 0, 0)
  return dateTime
}

const requestNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  const permission = await Notification.requestPermission()
  return permission === 'granted'
}

const notifyEvent = (event) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return
  const dateTime = getEventDateTime(event)
  const when = dateTime.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  const title = 'Rappel irrigation'
  const body = `${event.parcelName} programmee le ${when}`
  new Notification(title, { body })
}

const scheduleNotifications = (events) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return []
  if (Notification.permission !== 'granted') return []
  const timers = []
  events.forEach((event) => {
    const dateTime = getEventDateTime(event)
    const delay = dateTime.getTime() - Date.now()
    if (delay <= 0 || delay > 2147483647) return
    timers.push(window.setTimeout(() => notifyEvent(event), delay))
  })
  return timers
}

export default function Irrigation() {
  const [parcels, setParcels] = useState([])
  const [selectedParcelId, setSelectedParcelId] = useState('')
  const [form, setForm] = useState({
    crop_type: 'ble',
    surface_ha: '',
    irrigation_method: 'goutte-a-goutte',
    ndvi_current: 0.55,
  })
  const [weatherDays, setWeatherDays] = useState([])
  const [currentWeather, setCurrentWeather] = useState(null)
  const [weatherSource, setWeatherSource] = useState('idle')
  const [weatherError, setWeatherError] = useState('')
  const [isWeatherLoading, setIsWeatherLoading] = useState(false)
  const [isCalculating, setIsCalculating] = useState(false)
  const [result, setResult] = useState(null)
  const [notificationPermission, setNotificationPermission] = useState(() => (
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
  ))
  const [calendarEvents, setCalendarEvents] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('agrivision_irrigation_events') || '[]')
    } catch {
      return []
    }
  })
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [selectedDayKey, setSelectedDayKey] = useState(toDateKey(new Date()))

  useEffect(() => {
    api.get('/api/parcels').then((res) => setParcels(res.data))
  }, [])

  const selectedParcel = useMemo(
    () => parcels.find((parcel) => parcel.id === selectedParcelId),
    [parcels, selectedParcelId]
  )

  useEffect(() => {
    if (!selectedParcel) return
    setForm((current) => ({
      ...current,
      crop_type: CALCULATOR_CROPS.includes(selectedParcel.crop_type) ? selectedParcel.crop_type : 'ble',
      surface_ha: selectedParcel.surface_ha || '',
      irrigation_method: selectedParcel.irrigation_method || 'goutte-a-goutte',
    }))
  }, [selectedParcel])

  useEffect(() => {
    localStorage.setItem('agrivision_irrigation_events', JSON.stringify(calendarEvents))
  }, [calendarEvents])

  useEffect(() => {
    if (!selectedParcel?.lat || !selectedParcel?.lng) return undefined

    const controller = new AbortController()
    const loadWeather = async () => {
      setIsWeatherLoading(true)
      setWeatherError('')
      setWeatherSource('loading')
      setWeatherDays([])
      setCurrentWeather(null)
      try {
        const params = new URLSearchParams({
          latitude: selectedParcel.lat,
          longitude: selectedParcel.lng,
          daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration,wind_speed_10m_max',
          hourly: 'relative_humidity_2m',
          current_weather: 'true',
          forecast_days: '7',
          timezone: 'auto',
        })
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Meteo indisponible')
        const normalized = normalizeWeather(await response.json())
        if (normalized.days.length < 7) throw new Error('Previsions incompletes')
        setWeatherDays(normalized.days)
        setCurrentWeather(normalized.current)
        setWeatherSource('open-meteo')
      } catch (err) {
        if (err.name !== 'AbortError') {
          setWeatherDays([])
          setCurrentWeather(null)
          setWeatherSource('error')
          setWeatherError("Impossible de recuperer la meteo reelle pour cette parcelle.")
        }
      } finally {
        setIsWeatherLoading(false)
      }
    }

    loadWeather()
    return () => controller.abort()
  }, [selectedParcel?.lat, selectedParcel?.lng])

  const weatherSummary = useMemo(() => {
    if (!weatherDays.length) {
      return { totalRain: 0, averageEt0: 0, maxWind: 0, dryDays: 0, hotDays: 0, pressure: '-' }
    }
    const totalRain = weatherDays.reduce((sum, day) => sum + day.rain, 0)
    const totalEffectiveRain = weatherDays.reduce((sum, day) => sum + getEffectiveRain(day.rain), 0)
    const averageEt0 = weatherDays.reduce((sum, day) => sum + computeEt0(day, selectedParcel?.lat), 0) / Math.max(weatherDays.length, 1)
    const maxWind = Math.max(...weatherDays.map((day) => day.wind))
    const dryDays = weatherDays.filter((day) => day.rain < 0.5).length
    const hotDays = weatherDays.filter((day) => day.tempMax >= 34).length
    const pressure = averageEt0 >= 6 && totalRain < 5 ? 'Elevee' : averageEt0 >= 4.5 && totalRain < 10 ? 'Moderee' : 'Faible'
    return { totalRain, totalEffectiveRain, averageEt0, maxWind, dryDays, hotDays, pressure }
  }, [weatherDays])

  const eventsByDay = useMemo(() => calendarEvents.reduce((groups, event) => {
    const key = toDateKey(event.date)
    return { ...groups, [key]: [...(groups[key] || []), event] }
  }, {}), [calendarEvents])

  const monthDays = useMemo(() => buildMonthDays(calendarMonth), [calendarMonth])
  const selectedDayEvents = eventsByDay[selectedDayKey] || []
  const upcomingEvents = useMemo(() => calendarEvents
    .filter((event) => new Date(event.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5), [calendarEvents])
  const latestEvents = useMemo(() => calendarEvents
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8), [calendarEvents])

  useEffect(() => {
    const timers = scheduleNotifications(upcomingEvents)
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [upcomingEvents, notificationPermission])

  const handleParcelChange = (parcelId) => {
    const parcel = parcels.find((item) => item.id === parcelId)
    setSelectedParcelId(parcelId)
    setResult(null)
    if (!parcel) return
    setForm((current) => ({
      ...current,
      crop_type: CALCULATOR_CROPS.includes(parcel.crop_type) ? parcel.crop_type : 'ble',
      surface_ha: parcel.surface_ha || '',
      irrigation_method: parcel.irrigation_method || 'goutte-a-goutte',
    }))
  }

  const handleCalculate = async (event) => {
    event.preventDefault()
    if (!selectedParcel) return
    if (weatherSource !== 'open-meteo' || weatherDays.length < 7) {
      setWeatherError("Le calcul exige une meteo reelle synchronisee pour les 7 prochains jours.")
      return
    }

    setIsCalculating(true)
    const calculated = computeIrrigationNeeds({
      cropType: form.crop_type,
      surfaceHa: Number(form.surface_ha),
      irrigationMethod: form.irrigation_method,
      ndvi: Number(form.ndvi_current),
      weatherDays,
      latitude: selectedParcel.lat,
    })

    try {
      const todayWeather = weatherDays[0]
      await api.post('/api/irrigation/calculate', {
        parcel_id: selectedParcel.id,
        crop_type: form.crop_type,
        surface_ha: Number(form.surface_ha),
        irrigation_method: form.irrigation_method,
        ndvi_current: Number(form.ndvi_current),
        temp_c: Number(todayWeather.temp),
        humidity_pct: Number(todayWeather.humidity),
        wind_speed_ms: Number(todayWeather.wind),
        solar_radiation_mj: Number(todayWeather.sun) * 2.1,
      })
    } catch {
      // Local calculation remains available if the API is unavailable.
    } finally {
      window.setTimeout(() => {
        setResult(calculated)
        setIsCalculating(false)
      }, 250)
    }
  }

  const handleAddToCalendar = () => {
    if (!result?.hasIrrigationNeed || !selectedParcel) return
    const newEvent = {
      id: `${selectedParcel.id}-${Date.now()}`,
      date: result.optimalDate,
      parcelId: selectedParcel.id,
      parcelName: selectedParcel.name,
      parcelColor: getParcelColor(selectedParcel.id),
      cropType: form.crop_type,
      volumeM3: result.sessionM3,
      method: form.irrigation_method,
      durationMin: Math.round(result.durationMinutes),
      startTime: '06:00',
      status: result.stress ? 'recommended' : 'scheduled',
      operator: 'Equipe terrain',
    }
    setCalendarEvents((events) => [newEvent, ...events])
    setSelectedDayKey(toDateKey(newEvent.date))
    setCalendarMonth(new Date(newEvent.date))
    if ('Notification' in window) {
      requestNotificationPermission().then((permissionGranted) => {
        setNotificationPermission(permissionGranted ? 'granted' : Notification.permission)
      })
    }
  }

  const handleCancelEvent = (eventId) => {
    if (!confirm('Voulez-vous annuler cette irrigation ?')) return
    setCalendarEvents((events) => events.filter((event) => event.id !== eventId))
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4">
      <PageHeader selectedParcel={selectedParcel} weatherSource={weatherSource} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <main className="space-y-6">
          <section className="rounded-xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
            <SectionTitle
              eyebrow="Calcul hydrique"
              title="Parametres de calcul"
              description="Les champs sont pre-remplis depuis la parcelle selectionnee. Les resultats utilisent la meteo 7 jours et la pluie effective."
            />

            <form onSubmit={handleCalculate} className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-4">
              <Field label="Parcelle" className="lg:col-span-2">
                <select value={selectedParcel?.id || ''} onChange={(e) => handleParcelChange(e.target.value)} className="field-control" required>
                  <option value="" disabled hidden>Choisissez une parcelle</option>
                  {parcels.map((parcel) => (
                    <option key={parcel.id} value={parcel.id} className="bg-[#0f1a10]">
                      {parcel.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Culture">
                <select value={form.crop_type} onChange={(e) => setForm({ ...form, crop_type: e.target.value })} className="field-control">
                  {CALCULATOR_CROPS.map((crop) => (
                    <option key={crop} value={crop} className="bg-[#0f1a10]">{CULTURE_LABELS[crop]}</option>
                  ))}
                </select>
              </Field>
              <Field label="Surface (ha)">
                <input type="number" min="0" step="0.01" value={form.surface_ha} onChange={(e) => setForm({ ...form, surface_ha: e.target.value })} className="field-control" required />
              </Field>
              <Field label="Methode" className="lg:col-span-2">
                <select value={form.irrigation_method} onChange={(e) => setForm({ ...form, irrigation_method: e.target.value })} className="field-control">
                  {IRRIGATION_METHODS.map((method) => (
                    <option key={method.value} value={method.value} className="bg-[#0f1a10]">{method.label}</option>
                  ))}
                </select>
              </Field>
              <div className="rounded-lg border border-white/[0.06] bg-[#0b140c] p-4 lg:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-400">NDVI actuel</p>
                    <p className="mt-1 text-xs text-gray-500">Valeur issue de Sentinel-2 ou saisie manuelle</p>
                  </div>
                  <span className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-sm font-black text-emerald-300">
                    {Number(form.ndvi_current).toFixed(2)}
                  </span>
                </div>
                <input type="range" min="0" max="1" step="0.01" value={form.ndvi_current} onChange={(e) => setForm({ ...form, ndvi_current: e.target.value })} className="mt-4 w-full accent-emerald-400" />
              </div>
              <button type="submit" disabled={!selectedParcel || isCalculating || weatherSource !== 'open-meteo' || weatherDays.length < 7} className="rounded-lg bg-emerald-500 px-5 py-3 text-sm font-black text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-400 lg:col-span-4">
                {isCalculating ? 'Calcul en cours...' : 'Calculer les besoins en eau'}
              </button>
            </form>
          </section>

          {selectedParcel ? (
            <WeatherDecisionPanel
              days={weatherDays}
              current={currentWeather}
              summary={weatherSummary}
              isLoading={isWeatherLoading}
              source={weatherSource}
              error={weatherError}
              parcel={selectedParcel}
            />
          ) : (
            <section className="rounded-3xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
              <p className="text-sm text-gray-300">Selectionnez une parcelle pour afficher les donnees meteo et calculer les besoins d'irrigation.</p>
            </section>
          )}

          {result ? (
            <section className="rounded-xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)] animate-fade-in">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <SectionTitle
                  eyebrow="Resultats"
                  title="Recommandation d'irrigation"
                  description="Bilan sur 7 jours : la session n'est proposee que lorsque le deficit cumule atteint le seuil de la methode choisie."
                />
                <button type="button" disabled={!result.hasIrrigationNeed} onClick={handleAddToCalendar} className="rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-4 py-2 text-sm font-black text-cyan-200 transition hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40">
                  Ajouter au calendrier
                </button>
              </div>
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
                <ResultTile label="Besoin prevu (7 j)" value={`${formatNumber(result.totalM3, 1)} m3`} detail={`${formatNumber(result.totalLiters, 0)} litres`} />
                <ResultTile label="Prochaine irrigation" value={result.hasIrrigationNeed ? formatDate(result.optimalDate) : 'Aucune'} detail={result.hasIrrigationNeed ? 'Demarrage 06:00' : 'Pluie et reserve suffisantes'} />
                <ResultTile label="Session recommandee" value={`${formatNumber(result.recommendedMm, 1)} mm`} detail={result.hasIrrigationNeed ? `${formatNumber(result.recommendedM3Ha, 0)} m3/ha` : `Seuil de ${result.triggerNetMm} mm non atteint`} />
                <ResultTile label="Duree estimee" value={result.hasIrrigationNeed ? `${Math.floor(result.durationMinutes / 60)} h ${Math.round(result.durationMinutes % 60)} min` : '—'} detail={getMethod(form.irrigation_method).label} />
              </div>
              <div className="mt-5 h-72 rounded-lg border border-white/[0.06] bg-[#0b140c] p-4">
                <Bar data={buildChart(result.rows)} options={chartOptions} />
              </div>
            </section>
          ) : null}
        </main>

        <aside className="space-y-6">
          <CalendarPanel
            calendarMonth={calendarMonth}
            setCalendarMonth={setCalendarMonth}
            monthDays={monthDays}
            eventsByDay={eventsByDay}
            selectedDayKey={selectedDayKey}
            setSelectedDayKey={setSelectedDayKey}
            selectedDayEvents={selectedDayEvents}
            weatherDays={weatherDays}
          />
          <UpcomingList events={upcomingEvents} onCancelEvent={handleCancelEvent} />
        </aside>
      </div>

      <HistoryTable events={latestEvents} />
    </div>
  )
}

function PageHeader({ selectedParcel, weatherSource }) {
  return (
    <header className="rounded-xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-emerald-300">Gestion de l'irrigation</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white">Planification hydrique</h1>
          <p className="mt-1 text-sm text-gray-400">Calcul FAO-56 simplifie, previsions meteo et calendrier operationnel.</p>
        </div>
        <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 lg:w-[520px]">
          <HeaderFact label="Parcelle" value={selectedParcel?.name || 'Aucune'} />
          <HeaderFact label="Surface" value={selectedParcel ? `${formatNumber(Number(selectedParcel.surface_ha), 2)} ha` : '-'} />
          <HeaderFact label="Meteo" value={weatherSource === 'open-meteo' ? 'Reelle synchronisee' : weatherSource === 'loading' ? 'Chargement' : 'Indisponible'} />
        </div>
      </div>
    </header>
  )
}

function HeaderFact({ label, value }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2">
      <p className="text-[10px] font-black uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 truncate text-sm font-bold text-white">{value}</p>
    </div>
  )
}

function SectionTitle({ eyebrow, title, description }) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-wider text-emerald-300">{eyebrow}</p>
      <h2 className="mt-1 text-lg font-black text-white">{title}</h2>
      {description ? <p className="mt-1 max-w-3xl text-sm leading-6 text-gray-400">{description}</p> : null}
    </div>
  )
}

function Field({ label, children, className = '' }) {
  return (
    <label className={`space-y-1.5 ${className}`}>
      <span className="block text-xs font-bold uppercase tracking-wide text-gray-400">{label}</span>
      {children}
    </label>
  )
}

function WeatherDecisionPanel({ days, current, summary, isLoading, source, error, parcel }) {
  const currentCondition = current ? getWeatherCondition({ rain: 0, code: current.code, sun: 0 }) : null
  return (
    <section className="rounded-3xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
      <div className="flex flex-col gap-4 border-b border-white/[0.06] pb-5 lg:flex-row lg:items-start lg:justify-between">
        <SectionTitle
          eyebrow="Meteo"
          title="Donnees decisionnelles"
          description="Previsions 7 jours basees sur les coordonnees GPS de la parcelle selectionnee."
        />
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone={source === 'open-meteo' ? 'green' : source === 'loading' ? 'cyan' : 'amber'} label={source === 'open-meteo' ? 'Meteo reelle Open-Meteo' : source === 'loading' ? 'Connexion meteo' : 'Meteo indisponible'} />
          <StatusBadge tone={isLoading ? 'cyan' : 'gray'} label={isLoading ? 'Mise a jour' : 'A jour'} />
          {parcel ? <StatusBadge tone="gray" label={`${formatNumber(parcel.lat, 3)}, ${formatNumber(parcel.lng, 3)}`} /> : null}
        </div>
      </div>

      {error ? (
        <div className="mt-4 rounded-3xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-200">
          {error}
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <WeatherMetric label="Pluie 7 j" value={`${formatNumber(summary.totalRain, 1)} mm`} detail="cumul prevu" />
          <WeatherMetric label="Pluie effective" value={`${formatNumber(summary.totalEffectiveRain, 1)} mm`} detail="estimee" />
          <WeatherMetric label="ET0 moyen" value={`${formatNumber(summary.averageEt0, 1)} mm/j`} detail="reference" />
          <WeatherMetric label="Jours secs" value={`${summary.dryDays}/7`} detail="pluie < 0.5 mm" />
          <WeatherMetric label="Pression" value={summary.pressure} detail={`${summary.hotDays} jours chauds`} />
        </div>
        <div className="grid gap-3">
          <div className="rounded-3xl border border-white/[0.06] bg-[#0b140c] p-4">
            <p className="text-xs font-black uppercase tracking-wide text-gray-500">Coordonnees</p>
            <p className="mt-1 text-sm font-bold text-white">{parcel ? parcel.name : 'Aucune parcelle sélectionnée'}</p>
            <p className="mt-2 text-sm text-gray-400">Latitude / Longitude</p>
            <p className="mt-1 text-sm font-semibold text-white">{parcel ? `${formatNumber(parcel.lat, 4)} , ${formatNumber(parcel.lng, 4)}` : '-'}</p>
          </div>
          <div className="rounded-3xl border border-white/[0.06] bg-[#0b140c] p-4">
            <p className="text-xs font-black uppercase tracking-wide text-gray-500">Meteo actuelle</p>
            {current ? (
              <div className="mt-3 space-y-3 text-white">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{currentCondition || 'Indetermine'}</span>
                  <span className="text-2xl">{current ? getWeatherIcon(currentCondition) : '—'}</span>
                </div>
                <div className="grid gap-2 text-sm text-gray-300">
                  <div className="flex items-center justify-between">
                    <span>Température</span>
                    <span className="font-semibold text-white">{formatNumber(current.temp, 1)}°</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Vent</span>
                    <span className="font-semibold text-white">{formatNumber(current.wind, 1)} m/s</span>
                  </div>
                  {Number.isFinite(current.humidity) ? (
                    <div className="flex items-center justify-between">
                      <span>Humidité</span>
                      <span className="font-semibold text-white">{formatNumber(current.humidity, 0)}%</span>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-400">Aucune donnée immédiate disponible.</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <div className="flex min-w-[720px] gap-3">
          {days.length === 0 ? (
            <div className="flex min-w-full items-center justify-center rounded-3xl border border-white/[0.06] bg-white/[0.02] px-6 py-12 text-center text-sm font-semibold text-gray-500">
              Aucune prevision reelle disponible pour le moment.
            </div>
          ) : days.map((day) => {
            const condition = getWeatherCondition(day)
            const icon = getWeatherIcon(condition)
            const accentClass = day.rain >= 5
              ? 'border-cyan-400/20 bg-cyan-500/5 text-cyan-100'
              : day.sun >= 8
                ? 'border-amber-400/20 bg-amber-500/5 text-amber-100'
                : 'border-white/[0.08] bg-white/[0.03] text-gray-100'

            return (
              <div key={toDateKey(day.date)} className={`min-w-[11rem] rounded-3xl border p-4 shadow-sm ${accentClass}`}>
                <div className="flex items-center justify-between">
                  <p className="text-xs uppercase tracking-wide text-gray-400">{new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(new Date(day.date))}</p>
                  <span className="text-2xl">{icon}</span>
                </div>
                <p className="mt-3 text-sm font-black uppercase tracking-wide text-white">{condition}</p>
                <p className="mt-4 text-4xl font-black text-white">{formatNumber(day.temp, 1)}°</p>
                <div className="mt-4 space-y-3 text-xs text-gray-300">
                  <div className="flex items-center justify-between gap-2">
                    <span>Min / max</span>
                    <span className="font-semibold text-white">{formatNumber(day.tempMin, 0)}° / {formatNumber(day.tempMax, 0)}°</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Pluie</span>
                    <span className="font-semibold text-white">{formatNumber(day.rain, 1)} mm</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Vent</span>
                    <span className="font-semibold text-white">{formatNumber(day.wind, 1)} m/s</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>ET0</span>
                    <span className="font-semibold text-white">{formatNumber(computeEt0(day, parcel?.lat), 1)} mm</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function WeatherMetric({ label, value, detail }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-[#0b140c] p-3">
      <p className="text-[10px] font-black uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-2 text-xl font-black text-white">{value}</p>
      <p className="mt-1 text-xs font-semibold text-gray-500">{detail}</p>
    </div>
  )
}

function StatusBadge({ tone = 'gray', label }) {
  const toneClass = {
    green: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    amber: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
    cyan: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300',
    gray: 'border-white/[0.08] bg-white/[0.03] text-gray-300',
  }[tone]

  return (
    <span className={`rounded-md border px-2.5 py-1 text-xs font-bold ${toneClass}`}>
      {label}
    </span>
  )
}

function ResultTile({ label, value, detail }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-[#0b140c] p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-3 text-xl font-black text-white">{value}</p>
      <p className="mt-1 text-xs font-semibold text-gray-500">{detail}</p>
    </div>
  )
}

function CalendarPanel({ calendarMonth, setCalendarMonth, monthDays, eventsByDay, selectedDayKey, setSelectedDayKey, selectedDayEvents, weatherDays }) {
  return (
    <section className="rounded-xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
      <div className="flex items-start justify-between gap-4">
        <SectionTitle eyebrow="Planning" title="Calendrier" />
        <div className="flex gap-2">
          <button type="button" onClick={() => setCalendarMonth(addDays(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1), -1))} className="calendar-nav" aria-label="Mois precedent">{'<'}</button>
          <button type="button" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))} className="calendar-nav" aria-label="Mois suivant">{'>'}</button>
        </div>
      </div>
      <CalendarLegend />
      <h3 className="mt-4 font-black capitalize text-white">{formatMonth(calendarMonth)}</h3>
      <IrrigationCalendar monthDays={monthDays} calendarMonth={calendarMonth} eventsByDay={eventsByDay} selectedDayKey={selectedDayKey} onSelectDay={setSelectedDayKey} weatherDays={weatherDays} />
      <DayDetails events={selectedDayEvents} selectedDayKey={selectedDayKey} />
    </section>
  )
}

function CalendarLegend() {
  const items = [
    ['done', 'Effectuee'],
    ['scheduled', 'Programmee'],
    ['recommended', 'Recommandee'],
    ['missed', 'Retardee'],
  ]
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {items.map(([status, label]) => (
        <span key={status} className="inline-flex items-center gap-2 rounded-md border border-white/[0.06] bg-white/[0.03] px-2.5 py-1 text-[11px] font-bold text-gray-300">
          <span className={`h-2 w-2 rounded-full ${statusClass(status)}`} />
          {label}
        </span>
      ))}
    </div>
  )
}

function IrrigationCalendar({ monthDays, calendarMonth, eventsByDay, selectedDayKey, onSelectDay, weatherDays }) {
  const weatherByDay = weatherDays.reduce((groups, day) => ({ ...groups, [toDateKey(day.date)]: day }), {})
  return (
    <div className="mt-4">
      <div className="hidden grid-cols-7 gap-1 text-center text-[10px] font-black uppercase tracking-wide text-gray-500 sm:grid">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <div key={`${day}-${index}`}>{day}</div>)}
      </div>
      <div className="mt-2 hidden grid-cols-7 gap-1 sm:grid">
        {monthDays.map((day) => {
          const key = toDateKey(day)
          const events = eventsByDay[key] || []
          const isCurrentMonth = day.getMonth() === calendarMonth.getMonth()
          const weather = weatherByDay[key]
          return (
            <button key={key} type="button" onClick={() => onSelectDay(key)} className={`min-h-16 rounded-md border p-2 text-left transition hover:border-emerald-400/30 ${selectedDayKey === key ? 'border-emerald-400/40 bg-emerald-400/10' : 'border-white/[0.05] bg-white/[0.02]'} ${isCurrentMonth ? 'text-white' : 'text-gray-600'}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-black">{day.getDate()}</span>
                {weather ? <span className={`h-1.5 w-1.5 rounded-full ${weather.rain >= 1 ? 'bg-cyan-400' : weather.sun >= 8 ? 'bg-amber-300' : 'bg-gray-400'}`} /> : null}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {events.slice(0, 3).map((event) => (
                  <span key={event.id} className={`h-2 w-2 rounded-full ${event.parcelColor || getParcelColor(event.parcelId)}`} />
                ))}
              </div>
            </button>
          )
        })}
      </div>
      <div className="space-y-2 sm:hidden">
        {Object.entries(eventsByDay).slice(0, 10).map(([key, events]) => (
          <button key={key} type="button" onClick={() => onSelectDay(key)} className="w-full rounded-lg border border-white/[0.06] bg-white/[0.03] p-3 text-left">
            <span className="text-sm font-black text-white">{formatDate(key)}</span>
            <span className="ml-2 text-xs font-semibold text-gray-500">{events.length} irrigation(s)</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function DayDetails({ events, selectedDayKey }) {
  return (
    <div className="mt-4 rounded-lg border border-white/[0.06] bg-[#0b140c] p-4">
      <h3 className="text-sm font-black text-white">{formatDate(selectedDayKey)}</h3>
      {events.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">Aucune irrigation programmee.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {events.map((event) => (
            <div key={event.id} className="rounded-md border border-white/[0.06] bg-white/[0.025] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-full ${event.parcelColor || getParcelColor(event.parcelId)}`} />
                  <p className="font-bold text-white">{event.parcelName}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase text-[#07120a] ${statusClass(event.status)}`}>{statusLabel(event.status)}</span>
              </div>
              <p className="mt-2 text-xs font-semibold text-gray-400">
                {formatNumber(event.volumeM3, 1)} m3 - {getMethod(event.method).label} - {event.startTime}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function UpcomingList({ events, onCancelEvent }) {
  return (
    <section className="rounded-xl border border-white/[0.06] bg-[#0f1a10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
      <SectionTitle eyebrow="A venir" title="Prochaines irrigations" />
      <div className="mt-4 space-y-2">
        {events.length === 0 ? <p className="text-sm text-gray-500">Aucune irrigation programmee.</p> : events.map((event) => (
          <div key={event.id} className="rounded-lg border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${event.parcelColor || getParcelColor(event.parcelId)}`} />
                <p className="font-bold text-white">{event.parcelName}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-cyan-300">{countdown(event.date)}</span>
                <button type="button" onClick={() => onCancelEvent(event.id)} className="rounded-md border border-red-400/20 bg-red-400/10 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-red-300 hover:bg-red-400/15 transition">
                  Annuler
                </button>
              </div>
            </div>
            <p className="mt-1 text-xs font-semibold text-gray-500">
              {formatDate(event.date)} - {CULTURE_LABELS[event.cropType] || event.cropType} - {formatNumber(event.volumeM3, 1)} m3
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

function HistoryTable({ events }) {
  return (
    <section className="overflow-hidden rounded-xl border border-white/[0.06] bg-[#0f1a10] shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
      <div className="flex items-center justify-between px-5 py-4">
        <SectionTitle eyebrow="Historique" title="Dernieres irrigations" />
        <span className="text-xs font-semibold text-gray-500">Scroll</span>
      </div>
      <div className="max-h-80 overflow-auto">
        <table className="w-full min-w-[760px] text-sm text-gray-200">
          <thead className="sticky top-0 bg-white/[0.04] text-left text-[11px] uppercase tracking-wider text-gray-400">
            <tr>
              <th className="px-5 py-3 font-bold">Date</th>
              <th className="px-5 py-3 font-bold">Parcelle</th>
              <th className="px-5 py-3 font-bold">Culture</th>
              <th className="px-5 py-3 font-bold">Volume</th>
              <th className="px-5 py-3 font-bold">Methode</th>
              <th className="px-5 py-3 font-bold">Duree</th>
              <th className="px-5 py-3 font-bold">Operateur</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {events.length === 0 ? (
              <tr><td colSpan="7" className="px-5 py-8 text-center text-gray-500">Aucune irrigation ajoutee au calendrier.</td></tr>
            ) : events.map((event) => (
              <tr key={event.id} className="hover:bg-white/[0.035]">
                <td className="px-5 py-3">{formatDate(event.date)}</td>
                <td className="px-5 py-3 font-semibold text-white">
                  <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${event.parcelColor || getParcelColor(event.parcelId)}`} />
                  {event.parcelName}
                </td>
                <td className="px-5 py-3">{CULTURE_LABELS[event.cropType] || event.cropType}</td>
                <td className="px-5 py-3">{formatNumber(event.volumeM3, 1)} m3</td>
                <td className="px-5 py-3">{getMethod(event.method).label}</td>
                <td className="px-5 py-3">{Math.floor(event.durationMin / 60)} h {event.durationMin % 60} min</td>
                <td className="px-5 py-3">{event.operator}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function statusClass(status) {
  if (status === 'done') return 'bg-emerald-400'
  if (status === 'missed') return 'bg-red-400'
  if (status === 'recommended') return 'bg-amber-400'
  return 'bg-cyan-400'
}

function statusLabel(status) {
  if (status === 'done') return 'Effectuee'
  if (status === 'missed') return 'Retardee'
  if (status === 'recommended') return 'Recommandee'
  return 'Programmee'
}

function countdown(date) {
  const diff = new Date(date) - new Date()
  const days = Math.ceil(diff / 86400000)
  if (days <= 0) return "Aujourd'hui"
  if (days === 1) return 'Demain'
  return `Dans ${days} jours`
}
