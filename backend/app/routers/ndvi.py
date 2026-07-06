from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db
from app.services.ndvi_service import fetch_sentinel2_ndvi_stub, interpret_ndvi

router = APIRouter(prefix="/api/ndvi", tags=["NDVI - Surveillance Satellitaire"])


@router.post("/parcels/{parcel_id}/refresh", response_model=schemas.NdviRecordOut)
def refresh_ndvi(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Recalcule le NDVI d'une parcelle a partir des dernieres donnees Sentinel-2."""
    parcel = db.query(models.Parcel).filter(
        models.Parcel.id == parcel_id, models.Parcel.user_id == current_user.id
    ).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcelle introuvable")

    ndvi_value = fetch_sentinel2_ndvi_stub(parcel.lat, parcel.lng)
    record = models.NdviRecord(parcel_id=parcel.id, ndvi_value=ndvi_value, recorded_at=datetime.utcnow())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/parcels/{parcel_id}/history", response_model=List[schemas.NdviRecordOut])
def ndvi_history(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = db.query(models.Parcel).filter(
        models.Parcel.id == parcel_id, models.Parcel.user_id == current_user.id
    ).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcelle introuvable")

    return (
        db.query(models.NdviRecord)
        .filter(models.NdviRecord.parcel_id == parcel_id)
        .order_by(models.NdviRecord.recorded_at.desc())
        .all()
    )


@router.get("/parcels/{parcel_id}/interpretation")
def ndvi_interpretation(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    latest = (
        db.query(models.NdviRecord)
        .filter(models.NdviRecord.parcel_id == parcel_id)
        .order_by(models.NdviRecord.recorded_at.desc())
        .first()
    )
    if not latest:
        raise HTTPException(status_code=404, detail="Aucune donnee NDVI pour cette parcelle")

    return {"ndvi_value": latest.ndvi_value, **interpret_ndvi(latest.ndvi_value)}
