from typing import List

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
