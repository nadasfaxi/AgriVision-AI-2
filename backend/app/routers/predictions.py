from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

router = APIRouter(prefix="/api/predictions", tags=["IA Predictive"])

"""
Les modeles reels (Random Forest / XGBoost) seront entraines sur l'historique
NDVI + meteo. Pour l'instant, ces endpoints exposent une logique heuristique
simple en attendant l'entrainement des modeles (Phase 4 du plan de dev).
"""


@router.post("/parcels/{parcel_id}/ndvi-forecast", response_model=schemas.PredictionOut)
def forecast_ndvi(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = _get_parcel(db, parcel_id, current_user.id)
    history = (
        db.query(models.NdviRecord)
        .filter(models.NdviRecord.parcel_id == parcel_id)
        .order_by(models.NdviRecord.recorded_at.desc())
        .limit(30)
        .all()
    )
    if not history:
        raise HTTPException(status_code=404, detail="Pas assez d'historique NDVI pour predire")

    # TODO: remplacer par un vrai modele Random Forest / XGBoost entraine
    valeurs = [r.ndvi_value for r in history]
    tendance = (valeurs[0] - valeurs[-1]) / max(len(valeurs), 1)
    ndvi_predicted = max(0.0, min(1.0, valeurs[0] + tendance * 7))

    prediction = models.Prediction(
        parcel_id=parcel_id, model_type="ndvi_forecast", ndvi_predicted=round(ndvi_predicted, 3)
    )
    db.add(prediction)
    db.commit()
    db.refresh(prediction)
    return prediction


@router.post("/parcels/{parcel_id}/water-stress", response_model=schemas.PredictionOut)
def predict_water_stress(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = _get_parcel(db, parcel_id, current_user.id)
    latest_ndvi = (
        db.query(models.NdviRecord)
        .filter(models.NdviRecord.parcel_id == parcel_id)
        .order_by(models.NdviRecord.recorded_at.desc())
        .first()
    )
    if not latest_ndvi:
        raise HTTPException(status_code=404, detail="Aucune donnee NDVI disponible")

    # TODO: remplacer par le modele XGBoost (NDVI, temperature, humidite, ETP)
    risk_level = "eleve" if latest_ndvi.ndvi_value < 0.3 else "moyen" if latest_ndvi.ndvi_value < 0.5 else "faible"

    prediction = models.Prediction(parcel_id=parcel_id, model_type="water_stress", risk_level=risk_level)
    db.add(prediction)
    db.commit()
    db.refresh(prediction)
    return prediction


@router.get("/parcels/{parcel_id}", response_model=List[schemas.PredictionOut])
def list_predictions(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    _get_parcel(db, parcel_id, current_user.id)
    return (
        db.query(models.Prediction)
        .filter(models.Prediction.parcel_id == parcel_id)
        .order_by(models.Prediction.created_at.desc())
        .all()
    )


def _get_parcel(db: Session, parcel_id: str, user_id: str) -> models.Parcel:
    parcel = db.query(models.Parcel).filter(
        models.Parcel.id == parcel_id, models.Parcel.user_id == user_id
    ).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcelle introuvable")
    return parcel
