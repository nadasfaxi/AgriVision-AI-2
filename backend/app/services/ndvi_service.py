"""
Calcul du NDVI (Normalized Difference Vegetation Index) a partir des bandes
Sentinel-2 (B8 = proche infrarouge / NIR, B4 = rouge visible / RED).

NDVI = (NIR - RED) / (NIR + RED)
"""
import numpy as np


def compute_ndvi(nir_band: np.ndarray, red_band: np.ndarray) -> np.ndarray:
    """Calcule le NDVI pixel par pixel a partir de deux bandes Sentinel-2."""
    nir = nir_band.astype("float32")
    red = red_band.astype("float32")
    denom = nir + red
    denom[denom == 0] = 1e-6  # evite la division par zero
    ndvi = (nir - red) / denom
    return np.clip(ndvi, -1.0, 1.0)


def ndvi_mean(ndvi_array: np.ndarray) -> float:
    """Retourne le NDVI moyen d'une parcelle (une seule valeur)."""
    return float(np.nanmean(ndvi_array))


def interpret_ndvi(ndvi_value: float) -> dict:
    """Traduit une valeur NDVI en interpretation agronomique (cf. document de conception)."""
    if ndvi_value < 0.1:
        return {"label": "Sol nu ou eau", "action": "Verifier la parcelle", "alert": "info"}
    if ndvi_value < 0.3:
        return {
            "label": "Vegetation faible / stress severe",
            "action": "Alerte rouge - intervention urgente",
            "alert": "critical",
        }
    if ndvi_value < 0.5:
        return {
            "label": "Vegetation moderee / stress leger",
            "action": "Surveillance accrue, irrigation possible",
            "alert": "warning",
        }
    if ndvi_value < 0.7:
        return {"label": "Vegetation saine", "action": "Situation normale", "alert": "info"}
    return {"label": "Vegetation tres dense et saine", "action": "Excellent etat des cultures", "alert": "info"}


def fetch_sentinel2_ndvi_stub(parcel_lat: float, parcel_lng: float) -> float:
    """
    STUB : a remplacer par l'appel reel a l'API Copernicus / Sentinel Hub.
    Ici on simule une valeur NDVI plausible en attendant l'integration.
    """
    # TODO: brancher sur Sentinel Hub / Copernicus Data Space Ecosystem
    import random

    return round(random.uniform(0.2, 0.85), 3)
