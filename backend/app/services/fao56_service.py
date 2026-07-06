"""
Calcul des besoins en eau selon la methode de reference FAO-56 Penman-Monteith.

ETP0 (evapotranspiration de reference, mm/jour) est calculee via une version
simplifiee de l'equation FAO-56, puis ajustee par le coefficient cultural (Kc)
propre a chaque type de culture pour obtenir l'ETc (besoin reel de la culture).
"""
import math
from datetime import datetime, timedelta

# Coefficients culturaux (Kc) moyens - a affiner par stade de croissance
KC_PAR_CULTURE = {
    "ble": 1.15,
    "mais": 1.20,
    "tomate": 1.15,
    "olive": 0.65,
    "agrume": 0.70,
    "vigne": 0.70,
    "defaut": 1.0,
}

# Duree d'irrigation approximative (litres/min) par methode
DEBIT_L_MIN = {
    "goutte-a-goutte": 4,
    "aspersion": 15,
    "gravitaire": 40,
}


def compute_etp0(temp_c: float, humidity_pct: float, wind_speed_ms: float,
                  solar_radiation_mj: float | None = None) -> float:
    """
    Version simplifiee de Penman-Monteith FAO-56 (approximation Hargreaves
    si le rayonnement solaire n'est pas fourni).
    """
    if solar_radiation_mj is None:
        # Approximation Hargreaves basee sur la temperature uniquement
        etp0 = 0.0023 * (temp_c + 17.8) * math.sqrt(max(wind_speed_ms, 0.5)) * 5
    else:
        delta = 4098 * (0.6108 * math.exp((17.27 * temp_c) / (temp_c + 237.3))) / ((temp_c + 237.3) ** 2)
        gamma = 0.0665
        es = 0.6108 * math.exp((17.27 * temp_c) / (temp_c + 237.3))
        ea = es * (humidity_pct / 100)
        etp0 = (
            0.408 * delta * solar_radiation_mj
            + gamma * (900 / (temp_c + 273)) * wind_speed_ms * (es - ea)
        ) / (delta + gamma * (1 + 0.34 * wind_speed_ms))

    return max(round(etp0, 2), 0.0)


def compute_water_needs(
    crop_type: str,
    surface_ha: float,
    irrigation_method: str,
    ndvi_current: float,
    temp_c: float,
    humidity_pct: float,
    wind_speed_ms: float,
    solar_radiation_mj: float | None = None,
) -> dict:
    """Calcule le besoin en eau total et le planning d'irrigation recommande."""
    etp0 = compute_etp0(temp_c, humidity_pct, wind_speed_ms, solar_radiation_mj)
    kc = KC_PAR_CULTURE.get(crop_type.lower(), KC_PAR_CULTURE["defaut"])
    etc_mm_day = etp0 * kc  # evapotranspiration reelle de la culture (mm/jour)

    # Ajustement selon le NDVI : une vegetation en stress (NDVI faible) necessite
    # un ajustement du coefficient d'efficacite d'irrigation
    if ndvi_current < 0.3:
        facteur_stress = 1.15
    elif ndvi_current < 0.5:
        facteur_stress = 1.05
    else:
        facteur_stress = 1.0

    etc_ajuste = etc_mm_day * facteur_stress

    # 1 mm sur 1 ha = 10 m3
    water_needed_m3 = round(etc_ajuste * 10 * surface_ha, 2)

    # Date optimale : demain matin si stress detecte, sinon dans 2 jours
    jours_avant = 1 if ndvi_current < 0.3 else 2
    optimal_date = datetime.utcnow() + timedelta(days=jours_avant)
    optimal_date = optimal_date.replace(hour=6, minute=0, second=0, microsecond=0)

    debit = DEBIT_L_MIN.get(irrigation_method, DEBIT_L_MIN["goutte-a-goutte"])
    duration_min = int((water_needed_m3 * 1000) / debit) if debit else 0

    return {
        "etp_mm_day": etc_ajuste,
        "water_needed_m3": water_needed_m3,
        "optimal_date": optimal_date,
        "duration_min": duration_min,
    }
