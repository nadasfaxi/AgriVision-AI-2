from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app import models, schemas
from app.auth import get_current_user
from app.database import get_db

router = APIRouter(prefix="/api/parcels", tags=["Parcelles"])


@router.post("", response_model=schemas.ParcelOut, status_code=201)
def create_parcel(
    payload: schemas.ParcelCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = models.Parcel(user_id=current_user.id, **payload.model_dump())
    db.add(parcel)
    db.commit()
    db.refresh(parcel)
    return parcel


@router.get("", response_model=List[schemas.ParcelOut])
def list_parcels(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return db.query(models.Parcel).filter(models.Parcel.user_id == current_user.id).all()


@router.get("/{parcel_id}", response_model=schemas.ParcelOut)
def get_parcel(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = _get_owned_parcel(db, parcel_id, current_user.id)
    return parcel


@router.put("/{parcel_id}", response_model=schemas.ParcelOut)
def update_parcel(
    parcel_id: str,
    payload: schemas.ParcelUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = _get_owned_parcel(db, parcel_id, current_user.id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(parcel, field, value)
    db.commit()
    db.refresh(parcel)
    return parcel


@router.delete("/{parcel_id}", status_code=204)
def delete_parcel(
    parcel_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    parcel = _get_owned_parcel(db, parcel_id, current_user.id)
    db.delete(parcel)
    db.commit()


def _get_owned_parcel(db: Session, parcel_id: str, user_id: str) -> models.Parcel:
    parcel = db.query(models.Parcel).filter(
        models.Parcel.id == parcel_id, models.Parcel.user_id == user_id
    ).first()
    if not parcel:
        raise HTTPException(status_code=404, detail="Parcelle introuvable")
    return parcel
