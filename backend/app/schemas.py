from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, EmailStr


# ---------- USER / AUTH ----------
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str
    language: str
    dark_mode: bool

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- PARCEL ----------
class ParcelCoordinate(BaseModel):
    lat: float
    lng: float


class ParcelCreate(BaseModel):
    name: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    surface_ha: Optional[float] = None
    crop_type: str
    polygon_coordinates: Optional[List[ParcelCoordinate]] = None
    plant_date: Optional[datetime] = None
    irrigation_method: Optional[str] = "goutte-a-goutte"


class ParcelUpdate(BaseModel):
    name: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    surface_ha: Optional[float] = None
    crop_type: Optional[str] = None
    polygon_coordinates: Optional[List[ParcelCoordinate]] = None
    irrigation_method: Optional[str] = None


class ParcelOut(BaseModel):
    id: str
    name: str
    lat: float
    lng: float
    surface_ha: float
    crop_type: str
    polygon_coordinates: Optional[List[ParcelCoordinate]] = None
    plant_date: Optional[datetime]
    irrigation_method: str

    class Config:
        from_attributes = True


# ---------- NDVI ----------
class NdviRecordOut(BaseModel):
    id: str
    ndvi_value: float
    image_url: Optional[str]
    recorded_at: datetime

    class Config:
        from_attributes = True


# ---------- IRRIGATION ----------
class IrrigationRequest(BaseModel):
    parcel_id: str
    crop_type: str
    surface_ha: float
    irrigation_method: str
    ndvi_current: float
    temp_c: float
    humidity_pct: float
    wind_speed_ms: float
    solar_radiation_mj: Optional[float] = None


class IrrigationResult(BaseModel):
    etp_mm_day: float
    water_needed_m3: float
    optimal_date: datetime
    duration_min: int


# ---------- PREDICTIONS ----------
class PredictionOut(BaseModel):
    id: str
    model_type: str
    ndvi_predicted: Optional[float]
    yield_pred: Optional[float]
    risk_level: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- NOTIFICATIONS ----------
class NotificationOut(BaseModel):
    id: str
    type: str
    message: str
    severity: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
