from fastapi import APIRouter, Depends, HTTPException
from geoalchemy2.elements import WKTElement
from sqlalchemy.orm import Session
from typing import List
from math import cos, radians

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
    parcel_data = _prepare_parcel_data(payload.model_dump())
    parcel = models.Parcel(user_id=current_user.id, **parcel_data)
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
    update_data = _prepare_parcel_data(payload.model_dump(exclude_unset=True), partial=True)
    for field, value in update_data.items():
        setattr(parcel, field, value)
    db.commit()
    db.refresh(parcel)
    return parcel


def _prepare_parcel_data(data: dict, partial: bool = False) -> dict:
    polygon = data.get("polygon_coordinates")
    if polygon:
        if len(polygon) < 3:
            raise HTTPException(status_code=400, detail="Le polygone doit contenir au moins 3 points")

        center_lat, center_lng = _polygon_center(polygon)
        data["lat"] = center_lat
        data["lng"] = center_lng
        data["surface_ha"] = round(_polygon_area_ha(polygon), 4)
        data["geom"] = WKTElement(f"POINT({center_lng} {center_lat})", srid=4326)

    if not partial and any(data.get(field) is None for field in ("lat", "lng", "surface_ha")):
        raise HTTPException(
            status_code=400,
            detail="Tracez un polygone ou fournissez latitude, longitude et surface",
        )

    return data


def _polygon_center(points: list[dict]) -> tuple[float, float]:
    lat = sum(point["lat"] for point in points) / len(points)
    lng = sum(point["lng"] for point in points) / len(points)
    return lat, lng


def _polygon_area_ha(points: list[dict]) -> float:
    if len(points) < 3:
        return 0

    ref_lat = radians(sum(point["lat"] for point in points) / len(points))
    meters_per_degree_lat = 111_320
    meters_per_degree_lng = 111_320 * cos(ref_lat)
    projected = [
        (point["lng"] * meters_per_degree_lng, point["lat"] * meters_per_degree_lat)
        for point in points
    ]

    area_m2 = 0
    for index, (x1, y1) in enumerate(projected):
        x2, y2 = projected[(index + 1) % len(projected)]
        area_m2 += x1 * y2 - x2 * y1

    return abs(area_m2) / 2 / 10_000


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
