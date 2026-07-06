"""Recuperation des donnees meteo via l'API gratuite Open-Meteo."""
import httpx

from app.config import settings


async def get_current_weather(lat: float, lng: float) -> dict:
    params = {
        "latitude": lat,
        "longitude": lng,
        "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
        "forecast_days": 7,
        "timezone": "auto",
    }
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(settings.weather_api_base_url, params=params)
        response.raise_for_status()
        return response.json()
