from typing import List
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db
from app.services.fao56_service import compute_water_needs

router = APIRouter(prefix="/api/irrigation", tags=["Irrigation Intelligente"])


@router.post("/calculate", response_model=schemas.IrrigationResult)
def calculate_irrigation(
    payload: schemas.IrrigationRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = db.query(models.Parcel).filter(
        models.Parcel.id == payload.parcel_id, models.Parcel.user_id == current_user.id
    ).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcelle introuvable")

    result = compute_water_needs(
        crop_type=payload.crop_type,
        surface_ha=payload.surface_ha,
        irrigation_method=payload.irrigation_method,
        ndvi_current=payload.ndvi_current,
        temp_c=payload.temp_c,
        humidity_pct=payload.humidity_pct,
        wind_speed_ms=payload.wind_speed_ms,
        solar_radiation_mj=payload.solar_radiation_mj,
    )

    record = models.IrrigationRec(
        parcel_id=parcel.id,
        water_needed_m3=result["water_needed_m3"],
        etp_mm=result["etp_mm_day"],
        optimal_date=result["optimal_date"],
        duration_min=result["duration_min"],
    )
    db.add(record)

    # Persist an in-app alert as well. A short de-duplication window avoids
    # filling the inbox when an operator recalculates the same parcel several
    # times while adjusting parameters.
    message = f"Nouveau calcul d'irrigation disponible pour la parcelle « {parcel.name} »."
    recent_alert = (
        db.query(models.Notification)
        .filter(
            models.Notification.user_id == current_user.id,
            models.Notification.type == "irrigation",
            models.Notification.message == message,
            models.Notification.created_at >= datetime.utcnow() - timedelta(hours=6),
        )
        .first()
    )
    if not recent_alert:
        severity = models.SeverityLevel.warning if payload.ndvi_current < 0.3 else models.SeverityLevel.info
        db.add(models.Notification(
            user_id=current_user.id,
            type="irrigation",
            message=message,
            severity=severity,
        ))

    db.commit()

    return result


@router.get("/parcels/{parcel_id}/calendar")
def irrigation_calendar(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = db.query(models.Parcel).filter(
        models.Parcel.id == parcel_id, models.Parcel.user_id == current_user.id
    ).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcelle introuvable")

    records = (
        db.query(models.IrrigationRec)
        .filter(models.IrrigationRec.parcel_id == parcel_id)
        .order_by(models.IrrigationRec.optimal_date.desc())
        .all()
    )
    return records
